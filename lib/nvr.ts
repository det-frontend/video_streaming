import { spawn, ChildProcess } from 'child_process'
import { promises as fs } from 'fs'
import path from 'path'
import axios from 'axios'

export interface NVRConfig {
  mode: 'proxy' | 'ffmpeg'
  baseUrl?: string
  username?: string
  password?: string
  storagePath?: string
  ffmpegBin: string
  hlsTempDir: string
  maxDurationSeconds: number
  segmentDuration: number
  cleanupTtlMinutes: number
}

export interface PlaybackRequest {
  voucherId: string
  cameraId: number
  startTime: string
  endTime: string
  prebufferSeconds?: number
  postbufferSeconds?: number
}

export interface PlaybackResult {
  playlistPath: string
  segmentDir: string
  duration: number
}

class NVRClient {
  private config: NVRConfig
  private activeProcesses: Map<string, ChildProcess> = new Map()
  private cleanupTimers: Map<string, NodeJS.Timeout> = new Map()

  constructor() {
    this.config = {
      mode: (process.env.VIDEO_MODE as 'proxy' | 'ffmpeg') || 'ffmpeg',
      baseUrl: process.env.NVR_BASE_URL,
      username: process.env.NVR_USERNAME,
      password: process.env.NVR_PASSWORD,
      storagePath: process.env.NVR_STORAGE_PATH || '/mnt/nvr',
      ffmpegBin: process.env.FFMPEG_BIN || '/usr/bin/ffmpeg',
      hlsTempDir: process.env.HLS_TEMP_DIR || '/tmp/hls',
      maxDurationSeconds: parseInt(process.env.HLS_MAX_DURATION_SECONDS || '120'),
      segmentDuration: parseInt(process.env.HLS_SEGMENT_DURATION || '2'),
      cleanupTtlMinutes: parseInt(process.env.HLS_CLEANUP_TTL_MINUTES || '15')
    }

    // Ensure temp directory exists
    this.ensureTempDir()

    // Setup cleanup on process exit
    process.on('SIGTERM', () => this.cleanup())
    process.on('SIGINT', () => this.cleanup())
  }

  private async ensureTempDir(): Promise<void> {
    try {
      await fs.mkdir(this.config.hlsTempDir, { recursive: true })
    } catch (error) {
      console.error('Failed to create HLS temp directory:', error)
    }
  }

  async generatePlayback(request: PlaybackRequest): Promise<PlaybackResult> {
    // Validate duration
    const startTime = new Date(request.startTime).getTime()
    const endTime = new Date(request.endTime).getTime()
    const duration = Math.floor((endTime - startTime) / 1000)

    if (duration <= 0) {
      throw new Error('Invalid time window: end time must be after start time')
    }

    if (duration > this.config.maxDurationSeconds) {
      throw new Error(`Duration ${duration}s exceeds maximum allowed ${this.config.maxDurationSeconds}s`)
    }

    // Apply pre/post buffer
    const prebuffer = request.prebufferSeconds || 3
    const postbuffer = request.postbufferSeconds || 3
    const adjustedStart = new Date(startTime - prebuffer * 1000).toISOString()
    const adjustedEnd = new Date(endTime + postbuffer * 1000).toISOString()

    if (this.config.mode === 'proxy') {
      return this.generateProxyPlayback(request, adjustedStart, adjustedEnd)
    } else {
      return this.generateFFmpegPlayback(request, adjustedStart, adjustedEnd)
    }
  }

  private async generateProxyPlayback(
    request: PlaybackRequest,
    startTime: string,
    endTime: string
  ): Promise<PlaybackResult> {
    // This would integrate with specific NVR APIs
    // For now, we'll fall back to ffmpeg mode
    console.warn('Proxy mode not fully implemented, falling back to ffmpeg mode')
    return this.generateFFmpegPlayback(request, startTime, endTime)
  }

  private async generateFFmpegPlayback(
    request: PlaybackRequest,
    startTime: string,
    endTime: string
  ): Promise<PlaybackResult> {
    const outputDir = path.join(this.config.hlsTempDir, request.voucherId)
    const playlistPath = path.join(outputDir, 'index.m3u8')
    
    // Create output directory
    await fs.mkdir(outputDir, { recursive: true })

    // For demo purposes, we'll create a test pattern video
    // In production, this would process actual NVR footage
    const duration = Math.floor((new Date(endTime).getTime() - new Date(startTime).getTime()) / 1000)
    
    return new Promise((resolve, reject) => {
      const ffmpegArgs = [
        '-f', 'lavfi',
        '-i', `testsrc2=duration=${duration}:size=1280x720:rate=25`,
        '-f', 'lavfi',
        '-i', `sine=frequency=1000:duration=${duration}`,
        '-c:v', 'libx264',
        '-preset', 'veryfast',
        '-g', '48',
        '-c:a', 'aac',
        '-b:a', '128k',
        '-hls_time', this.config.segmentDuration.toString(),
        '-hls_list_size', '0',
        '-hls_segment_filename', path.join(outputDir, 'segment-%d.ts'),
        '-f', 'hls',
        playlistPath
      ]

      const ffmpeg = spawn(this.config.ffmpegBin, ffmpegArgs)
      this.activeProcesses.set(request.voucherId, ffmpeg)

      let stderr = ''
      ffmpeg.stderr.on('data', (data) => {
        stderr += data.toString()
      })

      ffmpeg.on('close', (code) => {
        this.activeProcesses.delete(request.voucherId)
        
        if (code === 0) {
          // Schedule cleanup
          this.scheduleCleanup(request.voucherId, outputDir)
          
          resolve({
            playlistPath,
            segmentDir: outputDir,
            duration
          })
        } else {
          console.error(`FFmpeg process exited with code ${code}:`, stderr)
          reject(new Error(`FFmpeg failed with code ${code}`))
        }
      })

      ffmpeg.on('error', (error) => {
        this.activeProcesses.delete(request.voucherId)
        console.error('FFmpeg process error:', error)
        reject(error)
      })
    })
  }

  private scheduleCleanup(voucherId: string, outputDir: string): void {
    // Clear existing timer if any
    const existingTimer = this.cleanupTimers.get(voucherId)
    if (existingTimer) {
      clearTimeout(existingTimer)
    }

    // Schedule new cleanup
    const timer = setTimeout(async () => {
      try {
        await fs.rm(outputDir, { recursive: true, force: true })
        console.log(`Cleaned up HLS files for voucher ${voucherId}`)
      } catch (error) {
        console.error(`Failed to cleanup HLS files for voucher ${voucherId}:`, error)
      } finally {
        this.cleanupTimers.delete(voucherId)
      }
    }, this.config.cleanupTtlMinutes * 60 * 1000)

    this.cleanupTimers.set(voucherId, timer)
  }

  async getPlaylist(voucherId: string): Promise<string | null> {
    const playlistPath = path.join(this.config.hlsTempDir, voucherId, 'index.m3u8')
    try {
      return await fs.readFile(playlistPath, 'utf-8')
    } catch {
      return null
    }
  }

  async getSegment(voucherId: string, segmentName: string): Promise<Buffer | null> {
    // Prevent path traversal
    if (segmentName.includes('..') || segmentName.includes('/')) {
      return null
    }

    const segmentPath = path.join(this.config.hlsTempDir, voucherId, segmentName)
    try {
      return await fs.readFile(segmentPath)
    } catch {
      return null
    }
  }

  async cancelPlayback(voucherId: string): Promise<void> {
    const process = this.activeProcesses.get(voucherId)
    if (process) {
      process.kill('SIGTERM')
      this.activeProcesses.delete(voucherId)
    }

    // Clear cleanup timer
    const timer = this.cleanupTimers.get(voucherId)
    if (timer) {
      clearTimeout(timer)
      this.cleanupTimers.delete(voucherId)
    }
  }

  async healthCheck(): Promise<{ ffmpegAvailable: boolean; tempDirWritable: boolean; mode: string }> {
    let ffmpegAvailable = false
    let tempDirWritable = false

    // Check ffmpeg
    try {
      const ffmpeg = spawn(this.config.ffmpegBin, ['-version'])
      await new Promise((resolve, reject) => {
        ffmpeg.on('close', (code) => {
          ffmpegAvailable = code === 0
          resolve(code)
        })
        ffmpeg.on('error', reject)
      })
    } catch {
      ffmpegAvailable = false
    }

    // Check temp dir
    try {
      const testFile = path.join(this.config.hlsTempDir, 'test-write')
      await fs.writeFile(testFile, 'test')
      await fs.unlink(testFile)
      tempDirWritable = true
    } catch {
      tempDirWritable = false
    }

    return {
      ffmpegAvailable,
      tempDirWritable,
      mode: this.config.mode
    }
  }

  private cleanup(): void {
    // Kill all active processes
    for (const [voucherId, process] of this.activeProcesses) {
      process.kill('SIGTERM')
    }
    this.activeProcesses.clear()

    // Clear all timers
    for (const timer of this.cleanupTimers.values()) {
      clearTimeout(timer)
    }
    this.cleanupTimers.clear()
  }
}

// Singleton instance
export const nvrClient = new NVRClient()