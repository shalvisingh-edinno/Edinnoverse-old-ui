import express from 'express';

const app = express();
app.use(express.json());

app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'simulation-service' }));

// TODO: Mount routers
// app.use('/simulation', simulationRouter);
// See: specs/api-contracts.md §6 (Simulation Service) + specs/integrations.md

const port = process.env.PORT ?? 3006;
app.listen(port, () => console.log(`simulation-service listening on port ${port}`));

export default app;
