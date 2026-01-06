#!/bin/bash
# Script to generate PWA icons from the existing 144x144 icon

# Check if ImageMagick is installed
if ! command -v convert &> /dev/null; then
    echo "ImageMagick is required but not installed. Please install it first."
    echo "You can install it with: brew install imagemagick"
    exit 1
fi

# Source icon
SOURCE_ICON="assets/icons/icon-144x144.png"

# Check if source icon exists
if [ ! -f "$SOURCE_ICON" ]; then
    echo "Source icon not found: $SOURCE_ICON"
    exit 1
fi

# Create icons directory if it doesn't exist
mkdir -p assets/icons

# Generate different sizes
echo "Generating PWA icons..."
convert "$SOURCE_ICON" -resize 72x72 assets/icons/icon-72x72.png
convert "$SOURCE_ICON" -resize 96x96 assets/icons/icon-96x96.png
convert "$SOURCE_ICON" -resize 128x128 assets/icons/icon-128x128.png
# 144x144 already exists
convert "$SOURCE_ICON" -resize 152x152 assets/icons/icon-152x152.png
convert "$SOURCE_ICON" -resize 192x192 assets/icons/icon-192x192.png
convert "$SOURCE_ICON" -resize 384x384 assets/icons/icon-384x384.png
convert "$SOURCE_ICON" -resize 512x512 assets/icons/icon-512x512.png

echo "Icons generated successfully!"
