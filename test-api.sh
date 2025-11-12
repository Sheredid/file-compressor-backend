#!/bin/bash

API_URL="http://localhost:8000/api/compress"
TEST_PDF="test-files/test.pdf"
TEST_IMAGE="test-files/test-image.jpg"
OUTPUT_DIR="output"

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

mkdir -p "$OUTPUT_DIR"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  PDF COMPRESSION TEST (3 LEVELS)${NC}"
echo -e "${BLUE}========================================${NC}\n"

if [ -f "$TEST_PDF" ]; then
  # Test 1: LOW (72 DPI - Smallest)
  echo -e "${YELLOW}📄 [1/3] LOW Quality (72 DPI - Web Only)${NC}"
  curl -X POST "$API_URL/pdf?quality=low" \
    -F "file=@$TEST_PDF" \
    --output "$OUTPUT_DIR/compressed-low.pdf" \
    -s -D - 2>/dev/null | grep -E "X-Original-Size|X-Compressed-Size|X-Compression-Ratio|X-Saved-Bytes"
  echo -e "${GREEN}✓ Saved: compressed-low.pdf${NC}\n"
  
  # Test 2: MEDIUM (100 DPI - Balanced)
  echo -e "${YELLOW}📄 [2/3] MEDIUM Quality (100 DPI - Email/Web)${NC}"
  curl -X POST "$API_URL/pdf?quality=medium" \
    -F "file=@$TEST_PDF" \
    --output "$OUTPUT_DIR/compressed-medium.pdf" \
    -s -D - 2>/dev/null | grep -E "X-Original-Size|X-Compressed-Size|X-Compression-Ratio|X-Saved-Bytes"
  echo -e "${GREEN}✓ Saved: compressed-medium.pdf${NC}\n"
  
  # Test 3: HIGH (150 DPI - Print OK)
  echo -e "${YELLOW}📄 [3/3] HIGH Quality (150 DPI - Print)${NC}"
  curl -X POST "$API_URL/pdf?quality=high" \
    -F "file=@$TEST_PDF" \
    --output "$OUTPUT_DIR/compressed-high.pdf" \
    -s -D - 2>/dev/null | grep -E "X-Original-Size|X-Compressed-Size|X-Compression-Ratio|X-Saved-Bytes"
  echo -e "${GREEN}✓ Saved: compressed-high.pdf${NC}\n"
else
  echo -e "${RED}❌ PDF test file not found: $TEST_PDF${NC}\n"
fi

# Optional: Image test
if [ -f "$TEST_IMAGE" ]; then
  echo -e "${BLUE}========================================${NC}"
  echo -e "${BLUE}  IMAGE COMPRESSION TEST${NC}"
  echo -e "${BLUE}========================================${NC}\n"
  
  echo -e "${YELLOW}🖼️  Testing Image (Quality: 60)${NC}"
  curl -X POST "$API_URL/image?quality=60" \
    -F "file=@$TEST_IMAGE" \
    --output "$OUTPUT_DIR/compressed-image.jpg" \
    -s -D - 2>/dev/null | grep -E "X-Original-Size|X-Compressed-Size|X-Compression-Ratio"
  echo -e "${GREEN}✓ Saved: compressed-image.jpg${NC}\n"
fi

# Summary
echo -e "${BLUE}========================================${NC}"
echo -e "${GREEN}✅ Tests completed!${NC}"
echo -e "${BLUE}========================================${NC}"
echo -e "${YELLOW}📂 Output files:${NC}\n"

if [ -d "$OUTPUT_DIR" ]; then
  ls -lh "$OUTPUT_DIR/"*.pdf 2>/dev/null | tail -n +2 | while read -r line; do
    echo "  $line"
  done
fi

echo ""
echo -e "${BLUE}📊 Quality Comparison:${NC}"
echo -e "  LOW    (72 DPI)  → Smallest file, web only"
echo -e "  MEDIUM (100 DPI) → Balanced, email/web ✅"
echo -e "  HIGH   (150 DPI) → Better quality, print OK"
echo ""
echo -e "${BLUE}📡 API Endpoints:${NC}"
echo -e "  PDF:   POST $API_URL/pdf?quality=low|medium|high"
echo -e "  Image: POST $API_URL/image?quality=1-100&format=jpeg|png|webp"
echo ""