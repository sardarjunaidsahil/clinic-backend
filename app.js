const express = require('express')
const cors    = require('cors')
const helmet  = require('helmet')
const morgan  = require('morgan')

const app = express()

const corsOptions = {
  origin: [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:3000',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174',
    'http://127.0.0.1:3000',
    process.env.FRONTEND_URL,
  ].filter(Boolean),
  credentials: true,
  methods: ['GET','POST','PUT','DELETE','PATCH','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
  optionsSuccessStatus: 204,
}

// CORS - allow frontend and preflight handling
app.use(cors(corsOptions))

app.use((req, res, next) => {
  const origin = req.headers.origin
  const allowed = [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:3000',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174',
    'http://127.0.0.1:3000',
    process.env.FRONTEND_URL,
  ].filter(Boolean)

  if (origin && allowed.includes(origin)) {
    res.header('Access-Control-Allow-Origin', origin)
    res.header('Access-Control-Allow-Credentials', 'true')
    res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,PATCH,OPTIONS')
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Authorization')
  }

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204)
  }

  next()
})

app.use(helmet({ crossOriginResourcePolicy: false }))
app.use(morgan('dev'))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'API running', time: new Date().toISOString() })
})

// Routes
app.use('/api/auth',         require('./src/routes/authRoutes'))
app.use('/api/appointments', require('./src/routes/appointmentRoutes'))
app.use('/api/doctors',      require('./src/routes/doctorRoutes'))
app.use('/api/services',     require('./src/routes/serviceRoutes'))
app.use('/api/reviews',      require('./src/routes/reviewRoutes'))
app.use('/api/contact',      require('./src/routes/contactRoutes'))
app.use('/api/admin',        require('./src/routes/adminRoutes'))
app.use('/api/patients',     require('./src/routes/patientRoutes'))
app.use('/api/upload',       require('./src/routes/uploadRoutes'))

// 404
app.use((req, res) => res.status(404).json({ success: false, message: `Route not found: ${req.originalUrl}` }))

// Error handler
app.use((err, req, res, next) => {
  console.error(err.message)
  if (err.code === 'P2002' || err.message?.includes('duplicate')) {
    return res.status(409).json({ success: false, message: 'Already exists' })
  }
  res.status(err.status || 500).json({ success: false, message: err.message || 'Server error' })
})

module.exports = app