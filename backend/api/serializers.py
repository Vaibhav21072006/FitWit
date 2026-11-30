from rest_framework import serializers
from api.models import User, ClothingItem, Transaction, Purchase, WardrobeItem

class UserRegisterSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=255)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate_email(self, value):
        value = value.lower()
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("Email already registered.")
        return value

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data['email'],
            email=validated_data['email'],
            password=validated_data['password'],
            name=validated_data['name'],
            credits=0.0
        )
        return user


class UserProfileSerializer(serializers.ModelSerializer):
    has_usable_password = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'name', 'email', 'picture', 'credits',
            'skin_tone', 'measurements', 'preferences', 'has_usable_password',
        ]

    def get_has_usable_password(self, obj):
        return obj.has_usable_password()


class UpdateProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['name', 'skin_tone', 'measurements', 'preferences']
        extra_kwargs = {
            'name': {'required': False},
            'skin_tone': {'required': False},
            'measurements': {'required': False},
            'preferences': {'required': False},
        }


class ClothingItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = ClothingItem
        fields = '__all__'


class TransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Transaction
        fields = ['id', 'user_id', 'amount', 'type', 'description', 'timestamp']


class PurchaseSerializer(serializers.ModelSerializer):
    item = ClothingItemSerializer(read_only=True)
    item_id = serializers.IntegerField(write_only=True)

    class Meta:
        model = Purchase
        fields = ['id', 'user_id', 'item_id', 'item', 'price_paid', 'size_selected', 'purchased_at']
        read_only_fields = ['user_id', 'price_paid', 'purchased_at']


class WardrobeItemSerializer(serializers.ModelSerializer):
    item = ClothingItemSerializer(read_only=True)
    item_id = serializers.IntegerField(write_only=True)

    class Meta:
        model = WardrobeItem
        fields = ['id', 'user_id', 'item_id', 'item', 'saved_at']
        read_only_fields = ['user_id', 'saved_at']
