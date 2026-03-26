# Mini Uber Frontend

A modern, Uber-like React application for ride-sharing. Built with Vite, React 18, TypeScript, and styled for a clean, intuitive UX.

## Features

- **🔐 Authentication**: Register and login as Rider or Driver
- **🚕 Ride Management**: Request rides, view nearby drivers, track status
- **👤 Driver Dashboard**: Go online/offline, track earnings, manage status
- **💳 Payments**: Process payments with Stripe integration
- **⭐ Rating System**: Rate drivers and riders after trips
- **📍 Location Tracking**: Real-time driver location updates
- **🎨 Modern UI**: Clean, responsive design inspired by Uber

## Project Structure

```
frontend/
├── src/
│   ├── components/           # Reusable UI components
│   │   ├── ui/              # Base UI components (Button, Card, Modal, etc.)
│   │   └── styles/          # Component-specific styles
│   ├── context/             # React Context for auth state
│   ├── pages/               # Full page components
│   ├── services/            # API integration
│   ├── styles/              # Global styles
│   ├── utils/               # Helper functions
│   ├── types.ts             # TypeScript type definitions
│   ├── config.ts            # Configuration variables
│   ├── App.tsx              # Main app component with routing
│   └── main.tsx             # React entry point
├── index.html               # HTML template
├── vite.config.ts           # Vite configuration
├── tsconfig.json            # TypeScript configuration
├── package.json             # Dependencies
├── .env                     # Environment variables (local)
└── .env.example             # Environment template

```

## Installation

### Prerequisites
- Node.js 18+ and npm/yarn
- Backend API running on `http://localhost:8080`

### Setup

1. **Install dependencies**:
   ```bash
   cd frontend
   npm install
   ```

2. **Configure environment**:
   ```bash
   cp .env.example .env
   # Edit .env to match your backend URL
   ```

3. **Start development server**:
   ```bash
   npm run dev
   ```
   Opens at `http://localhost:5173`

## Running the App

### Development
```bash
npm run dev
```
Runs with hot module replacement (HMR).

### Build for Production
```bash
npm run build
```
Creates optimized bundle in `dist/`.

### Preview Production Build
```bash
npm run preview
```
Serves the production build locally.

### Type Checking
```bash
npm run lint
```
Runs TypeScript compiler without emitting.

## API Integration

The frontend communicates with the Mini Uber backend API Gateway on port 8080.

### Key Endpoints:
- **Auth**: `/api/auth/login`, `/api/auth/register`
- **Rides**: `/api/rides`, `/api/rides/{id}`, `/api/rides/{id}/accept`
- **Driver**: `/api/drivers/{id}`, `/api/location/driver/update`
- **Location**: `/api/location/drivers/nearby`, `/api/location/driver/{id}`
- **Payments**: `/api/payments/create-intent`, `/api/payments/confirm`

See [POSTMAN_TESTING_GUIDE.md](../docs/POSTMAN_TESTING_GUIDE.md) for full API documentation.

## Test Credentials

Use these credentials to test the application:

**Rider:**
- Email: `rider1@example.com`
- Password: `password123`

**Driver:**
- Email: `driver1@example.com`
- Password: `password123`

## Usage Examples

### 1. Register New Account
1. Click "Create Account"
2. Select Rider or Driver
3. Fill in details and submit
4. Login with your credentials

### 2. Request a Ride (Rider)
1. Login as rider
2. Select pickup and destination
3. Click "Request Ride"
4. View nearby drivers
5. Complete ride and rate driver

### 3. Accept Rides (Driver)
1. Login as driver
2. Select location and go online
3. System shows available rides
4. Accept and complete rides
5. Track earnings

### 4. Payment Flow
1. After completing a ride
2. Navigate to Payments page
3. Enter amount and select payment method
4. Process payment
5. View payment history

## Architecture

### State Management
- **AuthContext**: Manages user authentication state and tokens
- **localStorage**: Persists auth tokens across sessions

### API Client
- **Axios**: HTTP client with interceptors for auth headers
- **Error Handling**: Centralized error messages and logging

### Styling
- **CSS Variables**: Consistent theming and spacing
- **CSS Grid/Flexbox**: Responsive layouts
- **Mobile-first**: Works on all screen sizes

## File Structure Details

### Pages
- **LoginPage**: User/driver login with role selection
- **RegisterPage**: Registration for new users/drivers
- **RiderPage**: Main ride request and tracking interface
- **DriverPage**: Driver dashboard with online status and earnings
- **PaymentPage**: Payment processing and history

### Components
- **UI Components**: Reusable Button, TextField, Card, Modal
- **Context**: AuthProvider for auth state management
- **Services**: API functions for all backend endpoints
- **Types**: TypeScript interfaces for data structures

## Configuration

### Environment Variables
```env
# API Gateway base URL
VITE_API_BASE_URL=http://localhost:8080

# Optional: Feature flags
VITE_ENABLE_STRIPE=true
VITE_ENABLE_MAP_INTEGRATION=true
```

### Customization
- **Colors**: Edit CSS variables in `styles/global.css`
- **Fonts**: Change in `index.html` and `global.css`
- **API Base URL**: Update `config.ts` or `.env`

## Troubleshooting

### 401 Unauthorized Errors
- Re-login to refresh access token
- Check if backend is running and accessible

### 404 Not Found
- Verify backend services are running: `docker-compose ps`
- Check API endpoints match your backend version

### Connection Refused
- Ensure backend API is running on port 8080
- Check `VITE_API_BASE_URL` in `.env`

### Styling Issues
- Clear browser cache
- Rebuild: `npm run build`
- Check CSS file imports in components

## Browser Support

- Modern browsers (Chrome, Firefox, Safari, Edge)
- Requires JavaScript enabled
- ES2020+ support needed

## Performance

- Vite for fast builds and HMR
- React 18 with automatic batching
- CSS variables for efficient theming
- Lazy loading ready for future optimization

## Future Enhancements

- [ ] Real-time map integration (Google Maps)
- [ ] WebSocket for live notifications
- [ ] In-app chat between riders and drivers
- [ ] Real Stripe payment integration
- [ ] Push notifications
- [ ] Ride history and receipts
- [ ] Dark mode theme
- [ ] Accessibility (a11y) improvements

## Contributing

1. Create a feature branch: `git checkout -b feature/your-feature`
2. Commit changes: `git commit -m 'Add feature'`
3. Push to branch: `git push origin feature/your-feature`
4. Create Pull Request

## License

MIT - See LICENSE file for details

## Support

For issues or questions:
1. Check existing issues in GitHub
2. Review API documentation: `/docs/POSTMAN_TESTING_GUIDE.md`
3. Check backend logs: `docker-compose logs`

---

**Ready to ride?** Start with `npm run dev` and login with test credentials! 🚕
