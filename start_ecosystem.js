const { spawn } = require('child_process');
const net = require('net');

// Process configuration
const services = [
  { name: 'MongoDB', port: 27017, command: 'mongod', args: [], cwd: process.cwd(), color: '\x1b[32m', optional: true },
  { name: 'Neo4j', port: 7687, command: 'neo4j', args: ['start'], cwd: process.cwd(), color: '\x1b[34m', optional: true },
  { name: 'Ollama', port: 11434, command: 'ollama', args: ['serve'], cwd: process.cwd(), color: '\x1b[36m' },
  { name: 'FastAPI (ML)', port: 8000, command: 'cd ml_backend && . venv/bin/activate && uvicorn main:app --host 0.0.0.0 --port 8000 --reload', args: [], cwd: process.cwd(), color: '\x1b[35m' },
  { name: 'Node.js API', port: 5001, command: 'npm', args: ['run', 'dev'], cwd: `${process.cwd()}/backend`, color: '\x1b[33m' },
  { name: 'React UI', port: 5173, command: 'npm', args: ['run', 'dev'], cwd: `${process.cwd()}/frontend`, color: '\x1b[35m' }
];

const state = {};

services.forEach(s => {
  state[s.name] = { status: '🟡 Checking', msg: 'Scanning port...', lastUpdate: Date.now() };
});

function drawDashboard() {
  console.clear();
  console.log('\x1b[1m\x1b[36m🚀 GraphEDU Autonomous Ecosystem Orchestrator\x1b[0m');
  console.log('='.repeat(110));
  
  // Table Header
  console.log(`\x1b[1m${'SERVICE'.padEnd(16)} | ${'PORT'.padEnd(6)} | ${'STATUS'.padEnd(20)} | ${'LATEST HEARTBEAT LOG'}\x1b[0m`);
  console.log('-'.repeat(110));

  services.forEach(s => {
    const info = state[s.name];
    const statusStr = info.status.padEnd(20);
    const portStr = s.port.toString().padEnd(6);
    
    // truncate msg
    let shortMsg = info.msg.replace(/\n|\r/g, ' ').substring(0, 50);
    if (info.msg.length > 50) shortMsg += '...';

    console.log(`${s.color}\x1b[1m${s.name.padEnd(16)}\x1b[0m | ${portStr} | ${statusStr} | \x1b[2m${shortMsg}\x1b[0m`);
  });
  
  console.log('-'.repeat(110));
  console.log('\x1b[3mPress Ctrl+C to stop local services and exit. External services will remain running.\x1b[0m\n');
}

function checkPort(port) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(1000);
    socket.on('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.on('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.on('error', () => {
      socket.destroy();
      resolve(false);
    });
    socket.connect(port, '127.0.0.1');
  });
}

function startProcess(service) {
  // Spawn detached so we can kill the entire process group later
  const proc = spawn(service.command, service.args, { cwd: service.cwd, shell: true, detached: true });
  service.proc = proc;

  const handleOutput = (data, isErrorStream) => {
    const lines = data.toString().split('\n').map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length === 0) return;
    const lastLine = lines[lines.length - 1]; // take the most recent line
    
    // Some apps write info to stderr (like Vite, Uvicorn). Check if it's an actual error.
    let isError = false;
    if (isErrorStream) {
        const errStr = lastLine.toLowerCase();
        isError = errStr.includes('error') || errStr.includes('errno') || errStr.includes('traceback');
    }
    
    const status = isError ? '\x1b[31m🔴 Error\x1b[0m' : '\x1b[32m🟢 Running\x1b[0m';
    
    state[service.name] = { status: status, msg: lastLine, lastUpdate: Date.now() };
    drawDashboard();
  };

  proc.stdout.on('data', (data) => handleOutput(data, false));
  proc.stderr.on('data', (data) => handleOutput(data, true));

  proc.on('close', (code) => {
    if (code !== 0 && code !== null) {
        state[service.name] = { status: '\x1b[31m🔴 Stopped\x1b[0m', msg: `Exited with code ${code}`, lastUpdate: Date.now() };
    } else {
        state[service.name] = { status: '\x1b[34m🔵 Finished\x1b[0m', msg: 'Process completed.', lastUpdate: Date.now() };
    }
    drawDashboard();
  });
  
  proc.on('error', (err) => {
      if (service.optional && err.code === 'ENOENT') {
         state[service.name] = { status: '\x1b[33m🟠 Skipped\x1b[0m', msg: `Command not found.`, lastUpdate: Date.now() };
      } else {
         state[service.name] = { status: '\x1b[31m🔴 Failed\x1b[0m', msg: `Failed to start: ${err.message}`, lastUpdate: Date.now() };
      }
      drawDashboard();
  });
}

async function init() {
  console.clear();
  console.log('Spawning Ecosystem Processes...\n');
  drawDashboard();

  for (const service of services) {
    const isRunning = await checkPort(service.port);
    if (isRunning) {
      state[service.name] = { status: '\x1b[32m🟢 External\x1b[0m', msg: `Already running on port ${service.port}`, lastUpdate: Date.now() };
      drawDashboard();
    } else {
      state[service.name] = { status: '🟡 Starting', msg: 'Initializing new process...', lastUpdate: Date.now() };
      drawDashboard();
      startProcess(service);
    }
  }
}

init();

// Cleanup on exit
process.on('SIGINT', () => {
    console.clear();
    console.log('\n\x1b[31m🛑 Shutting down spawned services...\x1b[0m');
    services.forEach(s => {
        if (s.proc && !s.proc.killed) {
            try {
                process.kill(-s.proc.pid, 'SIGKILL'); // kill process tree
            } catch (e) {
                s.proc.kill('SIGINT');
            }
        }
    });
    setTimeout(() => {
        console.log('✅ Local orchestrator shut down successfully (External background services were left untouched).');
        process.exit(0);
    }, 1500);
});
