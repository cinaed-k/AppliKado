// Run locally; do not commit the output or share it publicly.
import {createECDH,randomBytes} from 'node:crypto';
const key=createECDH('prime256v1');key.generateKeys();
// ECDH private keys occasionally omit leading zero bytes; pad to 32 bytes.
const privateKey=key.getPrivateKey(), padded=Buffer.concat([Buffer.alloc(32-privateKey.length),privateKey]);
console.log('AK_VAPID_PUBLIC_KEY='+key.getPublicKey().toString('base64url'));
console.log('AK_VAPID_PRIVATE_KEY='+padded.toString('base64url'));
console.log('AK_PUSH_CRON_SECRET='+randomBytes(32).toString('hex'));
