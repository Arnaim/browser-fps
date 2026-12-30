import { createGameServer } from './app.ts';
const port=Number(process.env.PORT ?? 2567);
if(!Number.isInteger(port)||port<1||port>65535) throw new Error('Invalid PORT');
const server=createGameServer();
server.listen(port,'0.0.0.0',()=>console.log('Development server listening on port '+port));
for(const signal of ['SIGTERM','SIGINT'] as const) process.on(signal,()=>server.close(()=>process.exit(0)));
