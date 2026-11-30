from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions, generics
from rest_framework.throttling import ScopedRateThrottle
from rest_framework_simplejwt.tokens import RefreshToken
from django.conf import settings
from django.contrib.auth import authenticate
from django.db.models import Q
from google.oauth2 import id_token as google_id_token
from google.auth.transport import requests as google_requests

from api.models import User, ClothingItem, Transaction, Purchase, WardrobeItem
from api.serializers import (
    UserRegisterSerializer, UserProfileSerializer, UpdateProfileSerializer,
    ClothingItemSerializer, TransactionSerializer, PurchaseSerializer, WardrobeItemSerializer
)
from api.services.scanner_service import process_scan_image
from api.services.skin_service import detect_skin_tone
from api.services.stylist_service import recommend_outfits, calculate_item_score
from api.services.weather_service import get_weather_forecast


class HealthView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response({"status": "ok", "app": "FitWit Django API", "version": "1.0.0"})


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = UserRegisterSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            refresh = RefreshToken.for_user(user)
            return Response({
                'access_token': str(refresh.access_token),
                'refresh_token': str(refresh),
                'token_type': 'bearer',
                'user_id': user.id,
                'name': user.name,
                'credits': user.credits
            }, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get('email', '').lower()
        password = request.data.get('password', '')
        user = authenticate(username=email, password=password)

        if not user:
            try:
                u = User.objects.get(email=email)
                if u.check_password(password):
                    user = u
            except User.DoesNotExist:
                pass

        if user:
            if not user.is_active:
                return Response({'detail': 'This account has been deactivated.'}, status=status.HTTP_403_FORBIDDEN)
            refresh = RefreshToken.for_user(user)
            return Response({
                'access_token': str(refresh.access_token),
                'refresh_token': str(refresh),
                'token_type': 'bearer',
                'user_id': user.id,
                'name': user.name,
                'email': user.email,
                'picture': user.picture,
                'credits': user.credits
            })
        return Response({'detail': 'Invalid email or password.'}, status=status.HTTP_401_UNAUTHORIZED)


def _build_unique_username(email: str) -> str:
    base = (email.split('@')[0] or 'user')[:120]
    candidate = base
    suffix = 1
    while User.objects.filter(username=candidate).exists():
        candidate = f"{base}_{suffix}"
        suffix += 1
    return candidate


class GoogleAuthView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'google_auth'

    def post(self, request):
        credential = request.data.get('credential')
        if not credential or not isinstance(credential, str):
            return Response(
                {'detail': 'Google credential token is required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        client_id = getattr(settings, 'GOOGLE_CLIENT_ID', '')
        if not client_id:
            return Response(
                {'detail': 'Google authentication is not configured on the server.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        try:
            idinfo = google_id_token.verify_oauth2_token(
                credential,
                google_requests.Request(),
                client_id,
                clock_skew_in_seconds=60,
            )
        except ValueError as exc:
            print(f"[GoogleAuth] ValueError: {exc}")
            return Response(
                {'detail': 'Invalid or expired Google token.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        except Exception as exc:
            print(f"[GoogleAuth] Exception: {exc}")
            return Response(
                {'detail': 'Failed to verify Google token.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        issuer = idinfo.get('iss')
        if issuer not in ('accounts.google.com', 'https://accounts.google.com'):
            return Response(
                {'detail': 'Invalid token issuer.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if not idinfo.get('email_verified'):
            return Response(
                {'detail': 'Google email address is not verified.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        sub = idinfo.get('sub')
        email = (idinfo.get('email') or '').strip().lower()
        if not sub or not email:
            return Response(
                {'detail': 'Google token is missing required user information.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        given_name = idinfo.get('given_name') or ''
        family_name = idinfo.get('family_name') or ''
        full_name = (idinfo.get('name') or f"{given_name} {family_name}".strip() or email.split('@')[0])
        picture = idinfo.get('picture') or None

        user = User.objects.filter(google_id=sub).first()
        if not user:
            user = User.objects.filter(email__iexact=email).first()

        if user:
            if not user.is_active:
                return Response(
                    {'detail': 'This account has been deactivated.'},
                    status=status.HTTP_403_FORBIDDEN,
                )
            updated_fields = []
            if not user.google_id:
                user.google_id = sub
                updated_fields.append('google_id')
            if picture and user.picture != picture:
                user.picture = picture
                updated_fields.append('picture')
            if not user.name and full_name:
                user.name = full_name
                updated_fields.append('name')
            if not user.first_name and given_name:
                user.first_name = given_name
                updated_fields.append('first_name')
            if not user.last_name and family_name:
                user.last_name = family_name
                updated_fields.append('last_name')
            if updated_fields:
                user.save(update_fields=updated_fields)
        else:
            user = User(
                username=_build_unique_username(email),
                email=email,
                name=full_name,
                first_name=given_name,
                last_name=family_name,
                google_id=sub,
                picture=picture,
                credits=0.0,
            )
            user.set_unusable_password()
            user.save()

        refresh = RefreshToken.for_user(user)
        return Response({
            'access_token': str(refresh.access_token),
            'refresh_token': str(refresh),
            'token_type': 'bearer',
            'user_id': user.id,
            'name': user.name,
            'email': user.email,
            'picture': user.picture,
            'credits': user.credits,
        }, status=status.HTTP_200_OK)


class ProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        serializer = UserProfileSerializer(request.user)
        return Response(serializer.data)

    def patch(self, request):
        serializer = UpdateProfileSerializer(request.user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(UserProfileSerializer(request.user).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class CatalogListView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = ClothingItemSerializer

    def get_queryset(self):
        queryset = ClothingItem.objects.all()
        gender = self.request.query_params.get('gender')
        category = self.request.query_params.get('category')
        style = self.request.query_params.get('style')
        search = self.request.query_params.get('search')
        skin_tone = self.request.query_params.get('skin_tone')
        size = self.request.query_params.get('size')

        if gender and gender.lower() != 'all':
            queryset = queryset.filter(Q(gender__iexact=gender) | Q(gender__iexact='unisex'))
        if category and category.lower() != 'all':
            queryset = queryset.filter(category__iexact=category)
        if style and style.lower() != 'all':
            queryset = queryset.filter(style__iexact=style)
        if search:
            queryset = queryset.filter(name__icontains=search)

        items = list(queryset)
        if skin_tone:
            items = [i for i in items if not i.skin_tone_match or skin_tone.lower() in [s.lower() for s in i.skin_tone_match]]
        if size:
            items = [i for i in items if not i.available_sizes or size.upper() in [s.upper() for s in i.available_sizes]]

        return items


class CatalogDetailView(generics.RetrieveAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = ClothingItemSerializer
    queryset = ClothingItem.objects.all()


class MeasureScanView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        image_base64 = request.data.get('image_base64', '')
        height = request.data.get('known_height_cm', 175.0)
        try:
            res = process_scan_image(image_base64, float(height))
            if request.user and request.user.is_authenticated:
                request.user.measurements = res
                request.user.save()
            return Response(res)
        except Exception as e:
            return Response({'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST)


class SkinScanView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        image_base64 = request.data.get('image_base64', '')
        try:
            res = detect_skin_tone(image_base64)
            if request.user and request.user.is_authenticated:
                request.user.skin_tone = res.get('tone')
                request.user.save()
            return Response(res)
        except Exception as e:
            return Response({'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST)


class WalletView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response({
            'balance': request.user.credits,
            'credits': request.user.credits,
            'user_id': request.user.id
        })


class WalletAddView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        return Response(
            {'detail': 'Direct credit top-up is disabled. Please use the payment gateway.'},
            status=status.HTTP_403_FORBIDDEN,
        )


class WalletHistoryView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = TransactionSerializer

    def get_queryset(self):
        limit = int(self.request.query_params.get('limit', 10))
        return Transaction.objects.filter(user=self.request.user).order_by('-timestamp')[:limit]


class PurchaseView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        purchases = Purchase.objects.filter(user=request.user).order_by('-purchased_at')
        serializer = PurchaseSerializer(purchases, many=True)
        return Response(serializer.data)

    def post(self, request):
        item_id = request.data.get('item_id')
        size = request.data.get('size_selected', 'M')

        try:
            item = ClothingItem.objects.get(id=item_id)
        except ClothingItem.DoesNotExist:
            return Response({'detail': 'Item not found'}, status=status.HTTP_404_NOT_FOUND)

        if not item.in_stock:
            return Response({'detail': 'Item is out of stock'}, status=status.HTTP_400_BAD_REQUEST)

        if request.user.credits < item.price:
            return Response({'detail': 'Insufficient wallet credits'}, status=status.HTTP_400_BAD_REQUEST)

        request.user.credits -= item.price
        request.user.save()

        purchase = Purchase.objects.create(
            user=request.user,
            item=item,
            price_paid=item.price,
            size_selected=size
        )

        Transaction.objects.create(
            user=request.user,
            amount=-item.price,
            type='purchase',
            description=f"Purchased {item.name} ({size})"
        )

        return Response(PurchaseSerializer(purchase).data, status=status.HTTP_201_CREATED)


class WardrobeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        items = WardrobeItem.objects.filter(user=request.user).order_by('-saved_at')
        serializer = WardrobeItemSerializer(items, many=True)
        return Response(serializer.data)

    def post(self, request):
        item_id = request.data.get('item_id')
        try:
            item = ClothingItem.objects.get(id=item_id)
        except ClothingItem.DoesNotExist:
            return Response({'detail': 'Item not found'}, status=status.HTTP_404_NOT_FOUND)

        wardrobe_item, _ = WardrobeItem.objects.get_or_create(user=request.user, item=item)
        return Response(WardrobeItemSerializer(wardrobe_item).data, status=status.HTTP_201_CREATED)


class StylistRecommendView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        user = request.user if request.user and request.user.is_authenticated else None
        res = recommend_outfits(user, request.data)
        return Response(res)


class StylistScoreView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, item_id):
        user = request.user if request.user and request.user.is_authenticated else None
        res = calculate_item_score(user, item_id)
        return Response(res)


class WeatherStylistView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        city = request.query_params.get('city', 'Mumbai')
        forecast = get_weather_forecast(city)
        styles = forecast.get('suggested_styles', ['casual'])
        items = ClothingItem.objects.filter(style__in=styles)[:6]
        forecast['items'] = ClothingItemSerializer(items, many=True).data
        return Response(forecast)


class TryOnGenerateView(APIView):
    """
    Secure endpoint for realistic AI virtual try-on generation.
    Accepts:
      - person_image: base64 string or data URL of webcam capture / user photo
      - item_id: ID of catalog item (or garment_image_url)
      - category: optional category ('top', 'dress', 'outerwear', etc.)
      - landmarks: optional MediaPipe pose landmarks array from client
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        from api.services.tryon_service import VirtualTryOnSynthesisEngine

        person_img_b64 = request.data.get('person_image', '') or request.data.get('image_base64', '')
        item_id = request.data.get('item_id')
        garment_url = request.data.get('garment_url', '')
        category = request.data.get('category', 'top')
        landmarks = request.data.get('landmarks', None)

        if not person_img_b64:
            return Response({'detail': 'Person image (person_image) is required.'}, status=status.HTTP_400_BAD_REQUEST)

        # Validate maximum payload size (~12MB base64)
        if len(person_img_b64) > 16 * 1024 * 1024:
            return Response({'detail': 'Image file size exceeds limit (max 12MB).'}, status=status.HTTP_400_BAD_REQUEST)

        # Resolve garment asset
        garment_asset_path = None
        if item_id:
            try:
                item = ClothingItem.objects.get(id=item_id)
                category = item.category
                garment_asset_path = getattr(item, 'mask_url', None) or item.image_url
            except ClothingItem.DoesNotExist:
                return Response({'detail': f'ClothingItem with ID {item_id} not found.'}, status=status.HTTP_404_NOT_FOUND)
        elif garment_url:
            garment_asset_path = garment_url
        else:
            garment_asset_path = '/garments/silk_trench.png'

        engine = VirtualTryOnSynthesisEngine.get_instance()

        try:
            person_bgr = engine.decode_image(person_img_b64)
            garment_img = engine.load_garment_asset(garment_asset_path)
            
            result = engine.synthesize(
                person_bgr=person_bgr,
                garment_any=garment_img,
                category=category,
                pose_landmarks=landmarks
            )

            # Build full absolute media URL
            media_url = request.build_absolute_uri(result['media_url'])
            result['media_url'] = media_url

            return Response(result, status=status.HTTP_200_OK)

        except Exception as e:
            import logging
            logging.getLogger("fitwit.tryon").exception("Virtual Try-on synthesis failed.")
            return Response({
                'detail': f'AI Try-on synthesis failed: {str(e)}',
                'status': 'error'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

