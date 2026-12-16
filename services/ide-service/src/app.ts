import express from 'express';

const app = express();
app.use(express.json());

app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'ide-service' }));

// TODO: Mount routers
// app.use('/ide/generate-code', generateRouter);
// app.use('/ide/compile', compileRouter);
// app.use('/ide/upload', uploadRouter);
// See: specs/api-contracts.md §5 (IDE Service)

const port = process.env.PORT ?? 3005;
app.listen(port, () => console.log(`ide-service listening on port ${port}`));

export default app;
