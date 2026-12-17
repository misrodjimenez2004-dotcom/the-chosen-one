// Single-command preview of the production build with a local room service.
import { preview } from 'vite'
import './index'
const app = await preview({
  preview: { host: '0.0.0.0', port: 3000, strictPort: true },
})
app.printUrls()
