import express from 'express';

const app = express();
app.use(express.json());

app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'asset-service' }));

// TODO: Mount routers
// app.use('/assets', assetRouter);  ← presigned URL generation + S3 metadata
// See: specs/api-contracts.md §12 (Asset Service)
// See: specs/integrations.md §11 (CloudFront CDN)

const port = process.env.PORT ?? 3008;
app.listen(port, () => console.log(`asset-service listening on port ${port}`));

export default app;
