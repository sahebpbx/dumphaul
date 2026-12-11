#!/bin/bash
# HaulFlow Demo Verification Script
# Runs: lint → unit tests → build → preview server → e2e tests

set -e  # Exit on any error

echo "🔍 HaulFlow Demo Verification"
echo "=============================="

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print step
print_step() {
  echo -e "\n${YELLOW}▶ $1${NC}"
}

# Function to print success
print_success() {
  echo -e "${GREEN}✓ $1${NC}"
}

# Function to print error
print_error() {
  echo -e "${RED}✗ $1${NC}"
}

# 1. Lint
print_step "Running ESLint..."
npm run lint
print_success "Lint passed"

# 2. Unit tests
print_step "Running unit tests (Vitest)..."
npm run test:unit -- --run
print_success "Unit tests passed"

# 3. Build
print_step "Building for production..."
npm run build
print_success "Build passed"

# 4. Start preview server in background
print_step "Starting preview server..."
npm run preview &
PREVIEW_PID=$!

# Wait for server to be ready
sleep 3

# Check if preview server is running
if curl -s http://localhost:4173 > /dev/null; then
  print_success "Preview server running on http://localhost:4173"
else
  print_error "Preview server failed to start"
  kill $PREVIEW_PID 2>/dev/null || true
  exit 1
fi

# 5. E2E tests
print_step "Running E2E tests (Playwright)..."
npm run test:e2e
print_success "E2E tests passed"

# Cleanup
print_step "Cleaning up..."
kill $PREVIEW_PID 2>/dev/null || true
print_success "Preview server stopped"

echo -e "\n${GREEN}✅ All verification steps passed!${NC}"
echo "=============================="