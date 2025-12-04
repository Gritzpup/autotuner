# AutoTuner - WRX Build Planner Tiltfile

# Redis Server (port 8352)
local_resource(
  'autotuner-redis',
  serve_cmd='redis-server --port 8352 --daemonize no',
  readiness_probe=probe(
    period_secs=5,
    exec=exec_action(['redis-cli', '-p', '8352', 'ping'])
  ),
  labels=['autotuner']
)

# Backend API (port 8351)
local_resource(
  'autotuner-backend',
  serve_cmd='cd backend && npm install && node server.js',
  deps=['backend'],
  readiness_probe=probe(
    period_secs=5,
    http_get=http_get_action(port=8351, path='/health')
  ),
  resource_deps=['autotuner-redis'],
  labels=['autotuner']
)

# Frontend (port 8350)
local_resource(
  'autotuner-frontend',
  serve_cmd='cd frontend && npm install && npm run dev',
  deps=['frontend'],
  readiness_probe=probe(
    period_secs=5,
    http_get=http_get_action(port=8350, path='/')
  ),
  resource_deps=['autotuner-backend'],
  labels=['autotuner']
)

print("""
╔═══════════════════════════════════════════════════════════════╗
║                    🏎️  AUTOTUNER STARTED  🏎️                  ║
║                   2008 WRX Build Planner                      ║
╠═══════════════════════════════════════════════════════════════╣
║  Frontend:  http://localhost:8350                             ║
║  Backend:   http://localhost:8351                             ║
║  Redis:     localhost:8352                                    ║
╠═══════════════════════════════════════════════════════════════╣
║  Features:                                                    ║
║  ✓ Browse 2008 WRX performance parts                         ║
║  ✓ Build your custom setup                                   ║
║  ✓ Calculate power gains                                     ║
║  ✓ Track costs and savings                                   ║
╚═══════════════════════════════════════════════════════════════╝
""")
