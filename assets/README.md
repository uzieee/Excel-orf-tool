# Assets Directory

This directory contains all static assets for the ORF Tool Excel Add-in.

## Required Images

For the add-in to work properly with Microsoft Office, you need the following icon files:

### Icon Files

- **icon-16.png** - 16x16 pixels - Used in Excel ribbon
- **icon-32.png** - 32x32 pixels - Used in add-in store and Excel ribbon
- **icon-64.png** - 64x64 pixels - High resolution icon for displays
- **icon-80.png** - 80x80 pixels - High resolution icon for Retina displays
- **default-logo.png** - 64x64 pixels - Default company logo placeholder

### Image Specifications

All icons should:

- Be PNG format with transparent background
- Have proper dimensions (no upscaling/downscaling)
- Use the ORF Tool brand colors
- Be optimized for file size
- Have clear, recognizable design at all sizes

### Creating Icons

You can create icons using:

1. **Design Tools**: Adobe Illustrator, Figma, Sketch
2. **Online Tools**:
   - [RealFaviconGenerator](https://realfavicongenerator.net/)
   - [Favicon.io](https://favicon.io/)
3. **Command Line**: ImageMagick for batch resizing

Example using ImageMagick:

```bash
convert source.png -resize 16x16 icon-16.png
convert source.png -resize 32x32 icon-32.png
convert source.png -resize 64x64 icon-64.png
convert source.png -resize 80x80 icon-80.png
```

### Default Company Logo

The `default-logo.png` is used when a company doesn't have a custom logo configured. It should:

- Be 64x64 pixels
- Represent the ORF Tool brand
- Have a transparent or neutral background
- Be professional and recognizable

## Placeholder Creation

For development purposes, you can create simple placeholder icons with solid colors:

```bash
# Using ImageMagick to create colored squares as placeholders
convert -size 16x16 xc:#0078D4 icon-16.png
convert -size 32x32 xc:#0078D4 icon-32.png
convert -size 64x64 xc:#0078D4 icon-64.png
convert -size 80x80 xc:#0078D4 icon-80.png
convert -size 64x64 xc:#E0E0E0 default-logo.png
```

Or use an online tool like [Placeholder.com](https://placeholder.com/).

## Note

**The assets in this directory are referenced in `manifest.xml` and must be present before building for production.**

If icons are missing, the add-in will still work but may show broken image icons in the Excel ribbon.





