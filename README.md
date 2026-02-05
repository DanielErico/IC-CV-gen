# CV Generator with AI Features

A professional CV generator with AI-powered content improvement, token-based billing, and Paystack payment integration.

## Features

- 🤖 **AI-Powered Suggestions**: Improve your CV content using Google Gemini API
- 💰 **Token System**: 100 free tokens to start, 20 tokens per AI suggestion
- 💳 **Secure Payments**: Purchase more tokens via Paystack
- 📄 **PDF Export**: Download your CV as a professional PDF
- 🎨 **Multiple Templates**: Choose from Modern, Classic, and Minimal designs
- 🌙 **Dark Mode**: Toggle between light and dark themes
- 📱 **Responsive Design**: Works on desktop and mobile devices

## Prerequisites

- Node.js (v16 or higher)
- Google Gemini API key ([Get one here](https://makersuite.google.com/app/apikey))
- Paystack API keys ([Get from dashboard](https://dashboard.paystack.com/#/settings/developers))

## Setup Instructions

### 1. Clone and Install Dependencies

```bash
# Install frontend dependencies
npm install

# Install backend dependencies
cd server
npm install
```

### 2. Configure Environment Variables

#### Backend Configuration (`server/.env`)

Create a `.env` file in the `server` directory:

```env
# Google Gemini API Key
GEMINI_API_KEY=your_gemini_api_key_here

# Paystack API Keys
PAYSTACK_SECRET_KEY=your_paystack_secret_key_here
PAYSTACK_PUBLIC_KEY=your_paystack_public_key_here

# Server Configuration
PORT=3001
NODE_ENV=development

# Session Secret (generate a random string)
SESSION_SECRET=your_random_session_secret_here

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:3001
```

#### Frontend Configuration (`.env`)

Create a `.env` file in the root directory:

```env
VITE_API_URL=http://localhost:3001/api
```

### 3. Start the Servers

#### Terminal 1 - Backend Server

```bash
cd server
npm run dev
```

The backend will start on `http://localhost:3001`

#### Terminal 2 - Frontend Server

```bash
npm run dev
```

The frontend will start on `http://localhost:3001`

## Usage

1. **Fill in your CV details** in the form sections (Personal, Summary, Education, Experience, Projects, Skills)
2. **Use AI Suggestions**: Click the "AI Improve" button next to any text field to get AI-powered suggestions
3. **Review and Apply**: Review the AI suggestion and choose to apply it or keep your original text
4. **Purchase Tokens**: When you run low on tokens, click "Buy More" to purchase additional tokens via Paystack
5. **Download PDF**: Click the "Download" button to export your CV as a PDF

## Token Pricing

- **Free Tokens**: 100 tokens (5 AI suggestions)
- **Cost per AI Suggestion**: 20 tokens

### Token Packages

- **Starter Pack**: 100 tokens for ₦500
- **Professional Pack**: 500 tokens + 50 bonus for ₦2,000
- **Premium Pack**: 1000 tokens + 150 bonus for ₦3,500

## Security Features

✅ API keys stored only on backend (never exposed to frontend)
✅ HTTPS enforcement in production
✅ CORS restricted to frontend domain
✅ Rate limiting (10 AI requests per minute)
✅ Input sanitization and validation
✅ Session-based authentication
✅ Helmet.js security headers

## API Endpoints

### Token Management
- `GET /api/tokens/balance` - Get current token balance
- `GET /api/tokens/pricing` - Get token pricing information

### AI Features
- `POST /api/ai/suggest` - Get AI suggestion for content

### Payment
- `POST /api/payment/initialize` - Initialize payment transaction
- `POST /api/payment/verify` - Verify payment transaction

## Development

### Backend Structure

```
server/
├── server.js              # Main Express server
├── services/
│   ├── aiService.js       # Gemini API integration
│   ├── tokenService.js    # Token management
│   └── paymentService.js  # Paystack integration
├── .env                   # Environment variables (not committed)
└── package.json
```

### Frontend Structure

```
src/
├── App.jsx                      # Main application component
├── components/
│   ├── TokenDisplay.jsx         # Token balance display
│   ├── AISuggestionButton.jsx   # AI suggestion button
│   └── TokenPurchaseModal.jsx   # Token purchase interface
├── services/
│   └── api.js                   # API service layer
└── main.jsx
```

## Troubleshooting

### Backend won't start
- Ensure all environment variables are set in `server/.env`
- Check that your Gemini API key and Paystack keys are valid
- Verify Node.js version is 16 or higher

### AI suggestions not working
- Check backend console for errors
- Verify Gemini API key is correct
- Ensure you have sufficient tokens

### Payment not processing
- Verify Paystack keys are correct (use test keys for development)
- Check network console for payment errors
- Ensure email is provided before payment

## License

MIT

## Support

For issues or questions, please open an issue on GitHub.
