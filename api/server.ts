import { buildApp } from './src/app';

const app = buildApp();
const PORT = Number(process.env.PORT || 3001);

app
    .listen({ port: PORT, host: '0.0.0.0' })
    .then(() => app.log.info(`API on :${PORT}`))
    .catch((err) => {
        app.log.error(err);
        process.exit(1);
    });
