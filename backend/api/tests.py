from unittest.mock import patch
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from api.models import User


@override_settings(GOOGLE_CLIENT_ID='test-google-client-id.apps.googleusercontent.com')
class GoogleAuthTests(APITestCase):
    url = '/api/auth/google/'

    @patch('api.views.google_id_token.verify_oauth2_token')
    def test_new_user_created_and_authenticated(self, mock_verify):
        mock_verify.return_value = {
            'iss': 'https://accounts.google.com',
            'sub': 'google-sub-12345',
            'email': 'NewUser@Example.com',
            'email_verified': True,
            'name': 'Aria Vance',
            'given_name': 'Aria',
            'family_name': 'Vance',
            'picture': 'https://lh3.googleusercontent.com/a/avatar',
        }

        res = self.client.post(self.url, {'credential': 'valid-id-token'}, format='json')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn('access_token', res.data)
        self.assertIn('refresh_token', res.data)
        self.assertEqual(res.data['name'], 'Aria Vance')
        self.assertEqual(res.data['email'], 'newuser@example.com')
        self.assertEqual(res.data['credits'], 0.0)

        user = User.objects.get(email='newuser@example.com')
        self.assertEqual(user.google_id, 'google-sub-12345')
        self.assertEqual(user.picture, 'https://lh3.googleusercontent.com/a/avatar')
        self.assertFalse(user.has_usable_password())

    @patch('api.views.google_id_token.verify_oauth2_token')
    def test_existing_user_linked_by_email(self, mock_verify):
        existing = User.objects.create_user(
            username='existing@example.com',
            email='existing@example.com',
            password='StrongPassword123!',
            name='Existing User',
        )
        mock_verify.return_value = {
            'iss': 'accounts.google.com',
            'sub': 'google-sub-99999',
            'email': 'existing@example.com',
            'email_verified': True,
            'name': 'Existing User',
            'picture': 'https://lh3.googleusercontent.com/a/pic2',
        }

        res = self.client.post(self.url, {'credential': 'valid-id-token'}, format='json')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['user_id'], existing.id)

        existing.refresh_from_db()
        self.assertEqual(existing.google_id, 'google-sub-99999')
        self.assertTrue(existing.has_usable_password())

    @patch('api.views.google_id_token.verify_oauth2_token')
    def test_invalid_token_rejected(self, mock_verify):
        mock_verify.side_effect = ValueError('Token expired')
        res = self.client.post(self.url, {'credential': 'bad-token'}, format='json')
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    @patch('api.views.google_id_token.verify_oauth2_token')
    def test_unverified_email_rejected(self, mock_verify):
        mock_verify.return_value = {
            'iss': 'https://accounts.google.com',
            'sub': 'google-sub-unverified',
            'email': 'unverified@example.com',
            'email_verified': False,
        }
        res = self.client.post(self.url, {'credential': 'unverified-token'}, format='json')
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    @patch('api.views.google_id_token.verify_oauth2_token')
    def test_deactivated_user_rejected(self, mock_verify):
        User.objects.create_user(
            username='inactive@example.com',
            email='inactive@example.com',
            password='StrongPassword123!',
            is_active=False,
        )
        mock_verify.return_value = {
            'iss': 'https://accounts.google.com',
            'sub': 'google-sub-inactive',
            'email': 'inactive@example.com',
            'email_verified': True,
        }
        res = self.client.post(self.url, {'credential': 'valid-id-token'}, format='json')
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

    def test_missing_credential_returns_400(self):
        res = self.client.post(self.url, {}, format='json')
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
