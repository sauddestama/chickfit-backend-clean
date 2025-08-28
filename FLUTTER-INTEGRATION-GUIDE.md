# Flutter Integration Guide - ChickFit Google OAuth

## Backend Setup (SUDAH SELESAI ✅)

### Endpoints Available:

#### 1. **Manual Registration** 
```
POST /api/auth/register
Content-Type: application/json

{
    "name": "John Farmer", 
    "email": "john@example.com",
    "password": "password123"
}
```

#### 2. **Manual Login**
```
POST /api/auth/login
Content-Type: application/json

{
    "email": "john@example.com",
    "password": "password123" 
}
```

#### 3. **Google OAuth - Web Flow (Recommended)**
```
GET /api/auth/google?mobile=true
→ Redirects to Google
→ After auth: redirects to deep link chickfit://auth/success?token=xxx
```

#### 4. **Google OAuth - API Flow (Alternative)**
```
GET /api/auth/google/mobile
→ Redirects to Google  
→ After auth: returns JSON response
```

## Flutter Implementation Options

### **Option 1: WebView Flow (Recommended)**

#### 1. Add Dependencies
```yaml
# pubspec.yaml
dependencies:
  webview_flutter: ^4.4.2
  url_launcher: ^6.2.1
```

#### 2. Google OAuth Widget
```dart
// lib/widgets/google_oauth_widget.dart
import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:url_launcher/url_launcher.dart';

class GoogleOAuthWidget extends StatefulWidget {
  final Function(String token, Map<String, dynamic> user) onSuccess;
  final Function(String error) onError;
  
  const GoogleOAuthWidget({
    Key? key,
    required this.onSuccess,
    required this.onError,
  }) : super(key: key);

  @override
  State<GoogleOAuthWidget> createState() => _GoogleOAuthWidgetState();
}

class _GoogleOAuthWidgetState extends State<GoogleOAuthWidget> {
  late final WebViewController controller;
  
  @override
  void initState() {
    super.initState();
    
    controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setNavigationDelegate(
        NavigationDelegate(
          onPageStarted: (String url) {
            // Check for deep link redirect
            if (url.startsWith('chickfit://auth/success')) {
              _handleAuthSuccess(url);
            }
          },
        ),
      )
      ..loadRequest(
        Uri.parse('https://your-backend-url.com/api/auth/google?mobile=true')
      );
  }

  void _handleAuthSuccess(String url) {
    final uri = Uri.parse(url);
    final token = uri.queryParameters['token'];
    final userParam = uri.queryParameters['user'];
    
    if (token != null && userParam != null) {
      try {
        final user = json.decode(Uri.decodeComponent(userParam));
        widget.onSuccess(token, user);
        Navigator.of(context).pop();
      } catch (e) {
        widget.onError('Failed to parse user data');
      }
    } else {
      widget.onError('Authentication failed');
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Login with Google'),
        leading: IconButton(
          icon: const Icon(Icons.close),
          onPressed: () => Navigator.of(context).pop(),
        ),
      ),
      body: WebViewWidget(controller: controller),
    );
  }
}
```

#### 3. Usage in Login Screen
```dart
// lib/screens/login_screen.dart
class LoginScreen extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Column(
        children: [
          // Manual login form fields...
          
          ElevatedButton(
            onPressed: () {
              // Manual login
              _handleManualLogin();
            },
            child: Text('Login'),
          ),
          
          SizedBox(height: 20),
          
          OutlinedButton.icon(
            icon: Icon(Icons.g_translate), // Use Google icon
            onPressed: () {
              // Google OAuth
              _showGoogleOAuth(context);
            },
            label: Text('Continue with Google'),
          ),
        ],
      ),
    );
  }

  void _showGoogleOAuth(BuildContext context) {
    showDialog(
      context: context,
      builder: (context) => GoogleOAuthWidget(
        onSuccess: (token, user) {
          // Save token to storage
          _saveAuthToken(token);
          // Navigate to main app
          Navigator.pushReplacementNamed(context, '/home');
        },
        onError: (error) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Login failed: $error')),
          );
        },
      ),
    );
  }

  Future<void> _handleManualLogin() async {
    // Your manual login implementation
    final response = await http.post(
      Uri.parse('https://your-backend-url.com/api/auth/login'),
      headers: {'Content-Type': 'application/json'},
      body: json.encode({
        'email': emailController.text,
        'password': passwordController.text,
      }),
    );
    
    if (response.statusCode == 200) {
      final data = json.decode(response.body);
      _saveAuthToken(data['data']['token']);
      Navigator.pushReplacementNamed(context, '/home');
    }
  }

  void _saveAuthToken(String token) {
    // Save to SharedPreferences or Secure Storage
  }
}
```

### **Option 2: URL Launcher Flow**

#### 1. Add Dependencies
```yaml
dependencies:
  url_launcher: ^6.2.1
  uni_links: ^0.5.1  # For deep link handling
```

#### 2. Deep Link Setup
```yaml
# android/app/src/main/AndroidManifest.xml
<activity
    android:name=".MainActivity"
    android:launchMode="singleTop"
    android:theme="@style/LaunchTheme">
    
    <!-- Add this intent filter -->
    <intent-filter android:autoVerify="true">
        <action android:name="android.intent.action.VIEW" />
        <category android:name="android.intent.category.DEFAULT" />
        <category android:name="android.intent.category.BROWSABLE" />
        <data android:scheme="chickfit" />
    </intent-filter>
</activity>
```

#### 3. Implementation
```dart
import 'package:uni_links/uni_links.dart';
import 'package:url_launcher/url_launcher.dart';

class AuthService {
  StreamSubscription? _linkSubscription;
  
  void initDeepLinks() {
    _linkSubscription = linkStream.listen((String link) {
      if (link.startsWith('chickfit://auth/success')) {
        _handleAuthSuccess(link);
      }
    });
  }

  Future<void> loginWithGoogle() async {
    const url = 'https://your-backend-url.com/api/auth/google?mobile=true';
    
    if (await canLaunchUrl(Uri.parse(url))) {
      await launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication);
    } else {
      throw 'Could not launch $url';
    }
  }

  void _handleAuthSuccess(String link) {
    final uri = Uri.parse(link);
    final token = uri.queryParameters['token'];
    final userParam = uri.queryParameters['user'];
    
    if (token != null && userParam != null) {
      // Handle successful authentication
      final user = json.decode(Uri.decodeComponent(userParam));
      // Save token and navigate
    }
  }

  void dispose() {
    _linkSubscription?.cancel();
  }
}
```

## Next Steps

### 1. **Setup Google Console** (WAJIB)
1. Buka https://console.cloud.google.com/apis/credentials  
2. Create OAuth 2.0 Client IDs (Web application)
3. Add redirect URIs:
   - `http://localhost:8080/api/auth/google/callback` (development)
   - `https://your-domain.com/api/auth/google/callback` (production)
4. Copy Client ID & Secret ke file `.env`

### 2. **Update .env File**
```env
GOOGLE_CLIENT_ID=your_actual_client_id_here
GOOGLE_CLIENT_SECRET=your_actual_client_secret_here
GOOGLE_CALLBACK_URL=https://your-backend-url.com/api/auth/google/callback
```

### 3. **Test Flow**
1. Start backend server
2. Test manual registration: `POST /api/auth/register`
3. Test Google OAuth: Open `http://localhost:8080/api/auth/google?mobile=true`

## API Responses

### Success Response (Both Manual & Google)
```json
{
  "success": true,
  "message": "Authentication successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "John Farmer",
      "email": "john@example.com", 
      "role": "farmer",
      "avatar_url": "https://lh3.googleusercontent.com/...",
      "auth_provider": "google",
      "created_at": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Authentication failed",
  "error": "Invalid credentials"
}
```

## Security Notes
- JWT token expires in 24 hours
- Store token securely using Flutter Secure Storage
- Validate token on each API request
- Handle token refresh/re-authentication