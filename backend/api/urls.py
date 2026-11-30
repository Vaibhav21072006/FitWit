from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from api.views import (
    HealthView, RegisterView, LoginView, GoogleAuthView, ProfileView, CatalogListView, CatalogDetailView,
    MeasureScanView, SkinScanView, WalletView, WalletAddView, WalletHistoryView,
    PurchaseView, WardrobeView, StylistRecommendView, StylistScoreView, WeatherStylistView,
    TryOnGenerateView
)

urlpatterns = [
    path('health/', HealthView.as_view(), name='health'),
    path('auth/register/', RegisterView.as_view(), name='register'),
    path('auth/login/', LoginView.as_view(), name='login'),
    path('auth/google/', GoogleAuthView.as_view(), name='google_auth'),
    path('auth/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('users/me/', ProfileView.as_view(), name='profile'),
    path('catalog/', CatalogListView.as_view(), name='catalog_list'),
    path('catalog/<int:pk>/', CatalogDetailView.as_view(), name='catalog_detail'),
    path('scan/measure/', MeasureScanView.as_view(), name='scan_measure'),
    path('scan/skin-tone/', SkinScanView.as_view(), name='scan_skin_tone'),
    path('tryon/generate/', TryOnGenerateView.as_view(), name='tryon_generate'),
    path('wallet/', WalletView.as_view(), name='wallet'),
    path('wallet/add/', WalletAddView.as_view(), name='wallet_add'),
    path('wallet/history/', WalletHistoryView.as_view(), name='wallet_history'),
    path('purchase/', PurchaseView.as_view(), name='purchase'),
    path('wardrobe/', WardrobeView.as_view(), name='wardrobe'),
    path('wardrobe/save/', WardrobeView.as_view(), name='wardrobe_save'),
    path('stylist/recommend/', StylistRecommendView.as_view(), name='stylist_recommend'),
    path('stylist/score/<int:item_id>/', StylistScoreView.as_view(), name='stylist_score'),
    path('stylist/weather/', WeatherStylistView.as_view(), name='stylist_weather'),
]
