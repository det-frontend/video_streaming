const fs = require('fs')
const path = require('path')

// Generate seed data
function generateVouchers(count = 50) {
  const vouchers = []
  const cashiers = ['Alice Johnson', 'Bob Smith', 'Carol Davis', 'David Wilson', 'Eva Brown', 'Frank Miller']
  const cameras = [1, 2, 3, 4, 5]
  
  for (let i = 1; i <= count; i++) {
    const voucherId = `VCH2025-${i.toString().padStart(6, '0')}`
    const cashier = cashiers[Math.floor(Math.random() * cashiers.length)]
    const cameraId = cameras[Math.floor(Math.random() * cameras.length)]
    
    // Generate random time in the last 30 days
    const daysAgo = Math.floor(Math.random() * 30)
    const hoursAgo = Math.floor(Math.random() * 24)
    const minutesAgo = Math.floor(Math.random() * 60)
    
    const openTime = new Date()
    openTime.setDate(openTime.getDate() - daysAgo)
    openTime.setHours(hoursAgo, minutesAgo, 0, 0)
    
    // Close time is 30 seconds to 5 minutes after open time
    const closeTime = new Date(openTime)
    const durationSeconds = 30 + Math.floor(Math.random() * 270) // 30s to 5min
    closeTime.setSeconds(closeTime.getSeconds() + durationSeconds)
    
    // Random amount between $5 and $500
    const amount = Math.round((5 + Math.random() * 495) * 100) / 100
    
    vouchers.push({
      voucher_id: voucherId,
      cashier,
      camera_id: cameraId,
      open_time: openTime.toISOString(),
      close_time: closeTime.toISOString(),
      amount
    })
  }
  
  return vouchers
}

// Generate and save seed data
const vouchers = generateVouchers(100)
const seedPath = path.join(__dirname, 'seed.json')

fs.writeFileSync(seedPath, JSON.stringify(vouchers, null, 2))
console.log(`Generated ${vouchers.length} vouchers and saved to ${seedPath}`)

// Display some sample data
console.log('\nSample vouchers:')
vouchers.slice(0, 5).forEach(v => {
  console.log(`${v.voucher_id} - ${v.cashier} - Camera ${v.camera_id} - $${v.amount}`)
})