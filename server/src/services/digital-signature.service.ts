import crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

export interface SignatureResult {
  signature: string; // base64 encoded signature
  publicKey: string; // base64 encoded public key
  algorithm: string; // 'RSA-SHA256'
  timestamp: Date;
}

export interface VerifyResult {
  valid: boolean;
  message?: string;
}

export class DigitalSignatureService {
  private privateKeyPath: string;
  private publicKeyPath: string;
  private keySize: number = 2048; // RSA key size

  constructor() {
    const keysDir = path.join(process.cwd(), 'keys');
    if (!fs.existsSync(keysDir)) {
      fs.mkdirSync(keysDir, { recursive: true });
    }
    this.privateKeyPath = path.join(keysDir, 'private.pem');
    this.publicKeyPath = path.join(keysDir, 'public.pem');
    
    // Generate keys if they don't exist
    if (!fs.existsSync(this.privateKeyPath) || !fs.existsSync(this.publicKeyPath)) {
      this.generateKeyPair();
    }
  }

  /**
   * Generate RSA key pair
   */
  private generateKeyPair(): void {
    const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
      modulusLength: this.keySize,
      publicKeyEncoding: {
        type: 'spki',
        format: 'pem'
      },
      privateKeyEncoding: {
        type: 'pkcs8',
        format: 'pem'
      }
    });

    fs.writeFileSync(this.privateKeyPath, privateKey);
    fs.writeFileSync(this.publicKeyPath, publicKey);
    console.log('RSA key pair generated successfully');
  }

  /**
   * Get public key
   */
  getPublicKey(): string {
    return fs.readFileSync(this.publicKeyPath, 'utf8');
  }

  /**
   * Create hash of receipt content
   */
  private createReceiptHash(receiptData: {
    number: number;
    apartmentId: string;
    amount: number;
    date: string;
    payerName?: string;
    payerIdNumber?: string;
    description?: string;
    items?: Array<{ description: string; quantity: number; unitPrice: number; sku?: string }>;
  }): string {
    // Create a canonical string representation of the receipt
    const canonicalData = JSON.stringify({
      number: receiptData.number,
      apartmentId: receiptData.apartmentId,
      amount: receiptData.amount,
      date: receiptData.date,
      payerName: receiptData.payerName || '',
      payerIdNumber: receiptData.payerIdNumber || '',
      description: receiptData.description || '',
      items: (receiptData.items || []).map(item => ({
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        sku: item.sku || ''
      }))
    }, null, 0); // Compact JSON to ensure consistency

    // Create SHA-256 hash
    return crypto.createHash('sha256').update(canonicalData).digest('hex');
  }

  /**
   * Sign receipt data
   */
  signReceipt(receiptData: {
    number: number;
    apartmentId: string;
    amount: number;
    date: string;
    payerName?: string;
    payerIdNumber?: string;
    description?: string;
    items?: Array<{ description: string; quantity: number; unitPrice: number; sku?: string }>;
  }): SignatureResult {
    // Create hash
    const hash = this.createReceiptHash(receiptData);

    // Read private key
    const privateKey = fs.readFileSync(this.privateKeyPath, 'utf8');

    // Sign the hash
    const signature = crypto.sign('RSA-SHA256', Buffer.from(hash), {
      key: privateKey,
      padding: crypto.constants.RSA_PKCS1_PADDING
    });

    // Read public key
    const publicKey = this.getPublicKey();

    return {
      signature: signature.toString('base64'),
      publicKey: Buffer.from(publicKey).toString('base64'),
      algorithm: 'RSA-SHA256',
      timestamp: new Date()
    };
  }

  /**
   * Verify receipt signature
   */
  verifySignature(
    receiptData: {
      number: number;
      apartmentId: string;
      amount: number;
      date: string;
      payerName?: string;
      payerIdNumber?: string;
      description?: string;
      items?: Array<{ description: string; quantity: number; unitPrice: number; sku?: string }>;
    },
    signature: string,
    publicKeyBase64?: string
  ): VerifyResult {
    try {
      // Create hash of current receipt data
      const hash = this.createReceiptHash(receiptData);

      // Get public key (use provided or default)
      let publicKey: string;
      if (publicKeyBase64) {
        publicKey = Buffer.from(publicKeyBase64, 'base64').toString('utf8');
      } else {
        publicKey = this.getPublicKey();
      }

      // Verify signature
      const signatureBuffer = Buffer.from(signature, 'base64');
      const isValid = crypto.verify(
        'RSA-SHA256',
        Buffer.from(hash),
        {
          key: publicKey,
          padding: crypto.constants.RSA_PKCS1_PADDING
        },
        signatureBuffer
      );

      if (isValid) {
        return { valid: true, message: 'Signature is valid' };
      } else {
        return { valid: false, message: 'Signature verification failed' };
      }
    } catch (error: any) {
      return { valid: false, message: `Verification error: ${error.message}` };
    }
  }
}

export const digitalSignatureService = new DigitalSignatureService();











