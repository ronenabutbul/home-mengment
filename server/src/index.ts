import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { remultExpress } from 'remult/remult-express';
import { remult } from 'remult';
import { pool } from './remult.config';
import './remult.config';
import * as entities from './entities';
import authRoutes from './api/auth.routes';
import { optionalAuth } from './middleware/auth.middleware';

const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Optional auth for Remult (BEFORE remult setup, so it can populate req.user)
app.use(optionalAuth);

// Remult API - must be before auth routes
// Filter out enums and only include actual entity classes
const entityClasses = Object.values(entities).filter(
  (item: any) => item && typeof item === 'function' && item.prototype && item.prototype.constructor
) as any[];

app.use(remultExpress({
  entities: entityClasses,
  getUser: (req) => {
    // Return user from request if authenticated
    const userPayload = (req as any).user;
    if (!userPayload) {
      return undefined;
    }
    
    // If userData exists (from authMiddleware or optionalAuth), use it
    if (userPayload.userData) {
      const user = {
        id: userPayload.userData.id,
        name: userPayload.userData.email,
        roles: [userPayload.userData.role],
        committeeId: userPayload.userData.committeeId
      };
      return user;
    }
    
    // Otherwise, construct from payload
    const user = {
      id: userPayload.userId,
      name: userPayload.email,
      roles: [userPayload.role],
      committeeId: undefined
    };
    return user;
  }
}));

// Auth routes
app.use('/api/auth', authRoutes);

// Receipt routes
import receiptRoutes from './api/receipt.routes';
app.use('/api/receipts', receiptRoutes);

// Payment routes
import paymentRoutes from './api/payment.routes';
app.use('/api/payments', paymentRoutes);

// Tax compliance routes
import taxComplianceRoutes from './api/tax-compliance.routes';
app.use('/api/tax-compliance', taxComplianceRoutes);

// Committee routes
import committeeRoutes from './api/committee.routes';
import receiptsRoutes from './api/receipts.routes';
app.use('/api/committee', committeeRoutes);
app.use('/api/receipts', receiptsRoutes);

// Digital signature routes
import digitalSignatureRoutes from './api/digital-signature.routes';
app.use('/api/digital-signature', digitalSignatureRoutes);

// Reports routes
import reportsRoutes from './api/reports.routes';
app.use('/api/reports', reportsRoutes);

// Surveys routes
import surveysRoutes from './api/surveys.routes';
app.use('/api/committee/surveys', surveysRoutes);
app.use('/api/owner/surveys', surveysRoutes);

// Owner routes (for profile updates)
import ownerRoutes from './api/owner.routes';
app.use('/api/owners', ownerRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Global error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Global error handler:', err);
  console.error('Error stack:', err.stack);
  res.status(500).json({ 
    error: err.message || 'Internal server error',
    details: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

// Test database connection on startup
async function startServer() {
  try {
    // Test database connection
    console.log('Testing database connection...');
    await pool.query('SELECT 1');
    console.log('Database connection successful');
    
    app.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  } catch (error: any) {
    console.error('Failed to start server:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      name: error.name
    });
    process.exit(1);
  }
}

startServer();
