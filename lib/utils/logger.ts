import * as fs from 'fs';
import * as path from 'path';

export interface VerifierLogEntry {
  timestamp: string;
  verifierId: number;
  status: 'success' | 'error' | 'running';
  message: string;
  executionTime?: number;
  error?: string;
}

export interface VerifierLogSummary {
  totalRuns: number;
  successfulRuns: number;
  failedRuns: number;
  averageExecutionTime: number;
  lastRun: string;
  runs: VerifierLogEntry[];
}

class VerifierLogger {
  private logDir: string;
  private logFile: string;
  private summaryFile: string;

  constructor() {
    this.logDir = path.join(process.cwd(), 'logs');
    this.logFile = path.join(this.logDir, 'verifier-logs.json');
    this.summaryFile = path.join(this.logDir, 'verifier-summary.json');
    this.ensureLogDirectory();
  }

  private ensureLogDirectory() {
    try {
      if (!fs.existsSync(this.logDir)) {
        console.log(`Creating logs directory: ${this.logDir}`);
        fs.mkdirSync(this.logDir, { recursive: true });
        console.log(`Logs directory created successfully: ${this.logDir}`);
      }
    } catch (error) {
      console.error('Error creating logs directory:', error);
      throw error;
    }
  }

  private readLogs(): VerifierLogEntry[] {
    try {
      if (fs.existsSync(this.logFile)) {
        const content = fs.readFileSync(this.logFile, 'utf8');
        return JSON.parse(content);
      }
    } catch (error) {
      console.error('Error reading log file:', error);
    }
    return [];
  }

  private writeLogs(logs: VerifierLogEntry[]) {
    try {
      // Ensure directory exists before writing
      this.ensureLogDirectory();
      fs.writeFileSync(this.logFile, JSON.stringify(logs, null, 2));
    } catch (error) {
      console.error('Error writing log file:', error);
    }
  }

  private updateSummary() {
    try {
      const logs = this.readLogs();
      const successfulRuns = logs.filter(log => log.status === 'success').length;
      const failedRuns = logs.filter(log => log.status === 'error').length;
      const totalRuns = logs.length;
      
      const executionTimes = logs
        .filter(log => log.executionTime)
        .map(log => log.executionTime!);
      
      const averageExecutionTime = executionTimes.length > 0 
        ? executionTimes.reduce((sum, time) => sum + time, 0) / executionTimes.length 
        : 0;

      const summary: VerifierLogSummary = {
        totalRuns,
        successfulRuns,
        failedRuns,
        averageExecutionTime,
        lastRun: logs.length > 0 ? logs[0].timestamp : '',
        runs: logs
      };

      // Ensure directory exists before writing
      this.ensureLogDirectory();
      fs.writeFileSync(this.summaryFile, JSON.stringify(summary, null, 2));
    } catch (error) {
      console.error('Error updating summary:', error);
    }
  }

  public logVerifierResult(entry: VerifierLogEntry): void {
    try {
      const logs = this.readLogs();
      logs.unshift(entry); // Add new entry at the beginning
      
      // Keep only the last 1000 entries to prevent file from growing too large
      if (logs.length > 1000) {
        logs.splice(1000);
      }
      
      this.writeLogs(logs);
      this.updateSummary();
      
      console.log(`Verifier ${entry.verifierId} ${entry.status}: ${entry.message}`);
    } catch (error) {
      console.error('Error logging verifier result:', error);
    }
  }

  public getLogs(): VerifierLogEntry[] {
    return this.readLogs();
  }

  public getSummary(): VerifierLogSummary | null {
    try {
      if (fs.existsSync(this.summaryFile)) {
        const content = fs.readFileSync(this.summaryFile, 'utf8');
        return JSON.parse(content);
      }
    } catch (error) {
      console.error('Error reading summary file:', error);
    }
    return null;
  }

  public clearLogs(): void {
    try {
      if (fs.existsSync(this.logFile)) {
        fs.unlinkSync(this.logFile);
      }
      if (fs.existsSync(this.summaryFile)) {
        fs.unlinkSync(this.summaryFile);
      }
      console.log('Logs cleared successfully');
    } catch (error) {
      console.error('Error clearing logs:', error);
    }
  }

  public getLogsByVerifierId(verifierId: number): VerifierLogEntry[] {
    const logs = this.readLogs();
    return logs.filter(log => log.verifierId === verifierId);
  }

  public getRecentLogs(limit: number = 10): VerifierLogEntry[] {
    const logs = this.readLogs();
    return logs.slice(0, limit);
  }
}

// Create a singleton instance
export const verifierLogger = new VerifierLogger();

// Export the logger class
export { VerifierLogger }; 