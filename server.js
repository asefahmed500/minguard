const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { Server: SocketIOServer } = require('socket.io');

const dev = process.env.NODE_ENV !== 'production';
const hostname = 'localhost';
const port = parseInt(process.env.PORT || '3000', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
    const httpServer = createServer((req, res) => {
        const parsedUrl = parse(req.url, true);
        handle(req, res, parsedUrl);
    });

    // Create Socket.IO server attached to HTTP server
    const io = new SocketIOServer(httpServer, {
        path: '/api/ws',
        addTrailingSlash: false,
        cors: {
            origin: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
            methods: ['GET', 'POST'],
        },
    });

    // Store io globally so it's accessible everywhere
    global.io = io;

    // Setup Socket.IO event handlers
    io.on('connection', (socket) => {
        console.log(`🔌 Client connected: ${socket.id}`);

        socket.emit('connection:established', {
            clientId: socket.id,
            timestamp: new Date(),
        });

        socket.on('subscribe:session', (sessionId) => {
            socket.join(`session:${sessionId}`);
            console.log(`📡 Client ${socket.id} subscribed to session:${sessionId}`);
        });

        socket.on('subscribe:dashboard', () => {
            socket.join('dashboard');
            console.log(`📡 Client ${socket.id} subscribed to dashboard`);
        });

        socket.on('disconnect', () => {
            console.log(`🔌 Client disconnected: ${socket.id}`);
        });
    });

    httpServer.listen(port, () => {
        console.log(`
🚀 MindGuard Server Started
   - Local:    http://${hostname}:${port}
   - Socket:   ws://${hostname}:${port}/api/ws
   - Mode:     ${dev ? 'development' : 'production'}
        `);
    });
});
