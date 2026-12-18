// Opt in with a local cloudtrack_demo database. Never seed the configured Atlas cluster.
const mongoose = require('mongoose')
const connectDatabase = require('../config/database')
const { Incident } = require('../models/Incident')

const examples = [
  ['VPN connection dropping intermittently', 'Network', 'Critical', 'Open', 'Alex Morgan'],
  ['Unable to access email on Outlook', 'Software', 'High', 'In Progress', 'Priya Shah'],
  ['Database replication lag', 'Database', 'Medium', 'Resolved', 'James Wilson'],
  ['New employee account access', 'Access', 'Low', 'Open', ''],
  ['High CPU usage on production server', 'Cloud', 'High', 'In Progress', 'Sofia Chen'],
  ['Suspicious sign-in attempt detected', 'Security', 'Critical', 'Resolved', 'Priya Shah'],
  ['Printer offline on third floor', 'Hardware', 'Low', 'Open', 'James Wilson'],
  ['Slow response from billing API', 'Software', 'High', 'In Progress', 'Alex Morgan'],
  ['Meeting room display flickering', 'Hardware'],
  ['Analytics export timeout', 'Database'],
  ['File sync paused on desktop', 'Software'],
  ['Shared drive permissions', 'Access'],
  ['Wireless access point unreachable', 'Network'],
  ['Report server storage alert', 'Cloud'],
  ['Certificate renewal failed', 'Security'],
  ['Laptop battery not charging', 'Hardware'],
  ['Missing calendar invitations', 'Software'],
  ['Build runner out of disk space', 'Cloud'],
  ['Sign-in code not received', 'Access'],
  ['Intermittent packet loss', 'Network'],
  ['Backup verification failed', 'Database'],
  ['Payroll portal loading slowly', 'Software'],
  ['Password reset link expired', 'Access'],
  ['Endpoint protection out of date', 'Security'],
  ['Container restart loop', 'Cloud'],
  ['DNS resolution delay', 'Network'],
  ['Headset microphone unavailable', 'Hardware'],
  ['Incorrect timezone in timesheets', 'Software'],
  ['Read replica connection limit', 'Database'],
  ['Mobile device enrollment failed', 'Access'],
  ['Workspace invitation pending', 'Access'],
  ['Slow file transfers between offices', 'Network'],
  ['Cloud storage quota exceeded', 'Cloud'],
  ['Docking station USB ports failing', 'Hardware'],
  ['Single sign-on redirect loop', 'Security'],
  ['Unable to install browser update', 'Software'],
  ['Firewall rule review', 'Security'],
  ['Order history query running slowly', 'Database'],
  ['Remote desktop session disconnects', 'Network'],
  ['Missing help desk notifications', 'Software'],
  ['Object storage upload rejected', 'Cloud'],
  ['Conference camera not recognized', 'Hardware'],
]

async function seed() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/cloudtrack_demo'
  if (!/^mongodb:\/\/(localhost|127\.0\.0\.1):\d+\/cloudtrack_demo$/.test(uri)) {
    throw new Error()
  }
  await connectDatabase(uri)
  if (await Incident.exists({})) {
    console.log('Demo skipped. The incidents collection already contains data.')
    return
  }
  const ages = [3, 6, 2, 4, 1, 3, 5, 2, 4, 1, 4, 3, 1, 3]
    .flatMap((count, day) => Array(count).fill(day))
  const people = ['Alex Morgan', 'Sofia Chen', 'James Wilson', 'Priya Shah', '']
  const now = Date.now()
  for (let i = examples.length - 1; i >= 0; i--) {
    const [title, category, priority, status, assignee] = examples[i]
    const age = ages[i] * 86400000 + (i + 1) * 600000
    const createdAt = new Date(now - age)
    const updatedAt = new Date(now - (i < 8 ? [2, 14, 32, 56, 96, 126, 213, 323][i] * 60000 : age - 180000))
    const incident = new Incident({
      number: await Incident.nextNumber(), title, category, createdAt, updatedAt,
      description: `${title}. Reported by the operations team during normal business hours. Please investigate the impact on staff and confirm when service is restored.`,
      priority: priority || ['Medium', 'High', 'Low', 'Medium', 'High', 'Medium', 'Low', 'Critical', 'Medium'][i % 9],
      status: status || ['Resolved', 'Open', 'Resolved', 'In Progress', 'Resolved', 'Open', 'In Progress'][i % 7],
      assignee: assignee ?? people[i % people.length],
    })
    await incident.save({ timestamps: false })
  }
  console.log('Added ' + examples.length + ' sample incidents to cloudtrack_demo.')
}

seed().catch(() => {
  console.error('Use a running local mongodb://127.0.0.1:27017/cloudtrack_demo database.')
  process.exitCode = 1
}).finally(() => mongoose.disconnect())
