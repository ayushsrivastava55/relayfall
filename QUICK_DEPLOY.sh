#!/bin/bash

# =====================================================================
# RelayFall - Quick Deploy to Stacks Testnet
# =====================================================================
# This script helps you deploy the lending pool contract to testnet

set -e

echo "🚀 RelayFall Lending Pool - Deploy to Stacks Testnet"
echo "======================================================"
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if clarinet is installed
echo "📋 Checking prerequisites..."
if ! command -v clarinet &> /dev/null; then
    echo -e "${RED}❌ Clarinet not found!${NC}"
    echo "Installing Clarinet..."
    npm install -g @hirosystems/clarinet
fi

echo -e "${GREEN}✅ Clarinet installed${NC}"
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo -e "${YELLOW}⚠️  No .env file found. Creating from template...${NC}"
    cp .env.example .env
    echo "⚠️  Please edit .env and add your configuration"
    echo ""
fi

# Create contracts directory if it doesn't exist
if [ ! -d contracts ]; then
    echo "📁 Creating contracts directory..."
    mkdir -p contracts
    clarinet init
fi

# Copy contract if needed
if [ ! -f contracts/lending-pool.clar ]; then
    echo "📄 Copying lending pool contract..."
    cp src/blockchain/contracts/lending-pool.clar contracts/
fi

echo ""
echo "📝 Next Steps:"
echo "======================================================"
echo ""
echo "1. 🌐 Get Testnet STX:"
echo "   https://faucet.stacks.co/"
echo ""
echo "2. 🔧 Check contract syntax:"
echo "   cd contracts"
echo "   clarinet check"
echo ""
echo "3. 🚀 Deploy to testnet:"
echo "   cd contracts"
echo "   clarinet publish"
echo ""
echo "4. ✅ Verify deployment:"
echo "   Check the explorer for your contract"
echo ""
echo "5. 🔗 Update your .env file with:"
echo "   VITE_STACKS_LENDING_POOL=<YOUR_CONTRACT_PRINCIPAL>"
echo ""
echo "======================================================"
echo -e "${GREEN}Ready to deploy! 🎉${NC}"
echo ""
