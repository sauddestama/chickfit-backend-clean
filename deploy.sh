#!/bin/bash

echo "🚀 ChickFit Backend - App Engine Deployment Script"
echo "=================================================="

# Check if gcloud is authenticated
echo "1. Checking authentication..."
if ! gcloud auth list --filter=status:ACTIVE --format="value(account)" | grep -q .; then
    echo "❌ Not authenticated. Please run: gcloud auth login"
    exit 1
fi

echo "✅ Authentication verified"

# Set project
echo "2. Setting project..."
gcloud config set project chickfit-project
echo "✅ Project set to chickfit-project"

# Check if App Engine app exists
echo "3. Checking App Engine app..."
if ! gcloud app describe >/dev/null 2>&1; then
    echo "📱 Creating App Engine app..."
    gcloud app create --region=asia-southeast2
    echo "✅ App Engine app created"
else
    echo "✅ App Engine app exists"
fi

# Deploy
echo "4. Starting deployment..."
echo "📦 Deploying to App Engine..."
gcloud app deploy --quiet

if [ $? -eq 0 ]; then
    echo ""
    echo "🎉 Deployment Successful!"
    echo "==============================================="
    echo "🌍 Your app is available at:"
    gcloud app browse --no-launch-browser
    echo ""
    echo "🔍 Health check:"
    APP_URL=$(gcloud app browse --no-launch-browser)
    echo "${APP_URL}/health"
    echo ""
    echo "📚 API Documentation:"
    echo "${APP_URL}/api"
    echo ""
    echo "✨ New features deployed:"
    echo "- Enhanced User Management APIs"
    echo "- Prescription Request Flow (waiting → approved)"
    echo "- Real-time Consultation Chat System"
    echo "- Complete Articles CRUD"
    echo "- Performance-optimized database"
    echo ""
else
    echo "❌ Deployment failed!"
    echo "Please check the errors above and try again."
    exit 1
fi