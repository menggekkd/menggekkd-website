import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const DEFAULT_WORKER_DIR = 'worker'
const DEFAULT_DATABASE_NAME = 'menggekkd-db'
const MIGRATIONS_DIR = 'migrations'

export function readMigrationFiles(workerDir = DEFAULT_WORKER_DIR) {
  const dir = join(workerDir, MIGRATIONS_DIR)
  if (!existsSync(dir)) return []

  return readdirSync(dir)
    .filter(file => file.endsWith('.sql'))
    .sort((a, b) => a.localeCompare(b))
}

export function buildD1MigrationCommands({
  databaseName = DEFAULT_DATABASE_NAME,
  migrations = readMigrationFiles(DEFAULT_WORKER_DIR),
  remote = false,
  workerDir = DEFAULT_WORKER_DIR,
} = {}) {
  return migrations.map(file => ({
    cwd: workerDir,
    args: [
      'd1',
      'execute',
      databaseName,
      remote ? '--remote' : '--local',
      '--file',
      join(MIGRATIONS_DIR, file),
    ],
  }))
}

export function formatMigrationCommand(command) {
  return `cd ${command.cwd} && wrangler ${command.args.join(' ')}`
}

function printHelp() {
  console.log(`Usage: node scripts/d1-migrate.mjs [--local|--remote] [--print] [--database <name>]

Options:
  --local             Apply migrations to local D1 storage (default)
  --remote            Apply migrations to the remote Cloudflare D1 database
  --print             Print commands without executing them
  --database <name>   D1 database name from worker/wrangler.toml
  --help              Show this help message`)
}

function parseArgs(argv) {
  const options = {
    databaseName: DEFAULT_DATABASE_NAME,
    print: false,
    remote: false,
  }

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--help' || arg === '-h') return { ...options, help: true }
    if (arg === '--print') {
      options.print = true
      continue
    }
    if (arg === '--local') {
      options.remote = false
      continue
    }
    if (arg === '--remote') {
      options.remote = true
      continue
    }
    if (arg === '--database') {
      const value = argv[i + 1]
      if (!value) throw new Error('--database requires a value')
      options.databaseName = value
      i += 1
      continue
    }
    throw new Error(`Unknown argument: ${arg}`)
  }

  return options
}

function runCli(argv) {
  const options = parseArgs(argv)
  if (options.help) {
    printHelp()
    return 0
  }

  const commands = buildD1MigrationCommands(options)
  if (commands.length === 0) {
    console.log('No D1 migrations found.')
    return 0
  }

  for (const command of commands) {
    console.log(formatMigrationCommand(command))
    if (options.print) continue

    const result = spawnSync('wrangler', command.args, {
      cwd: command.cwd,
      stdio: 'inherit',
    })
    if (result.status !== 0) return result.status ?? 1
  }

  return 0
}

const isCli = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]
if (isCli) {
  try {
    process.exitCode = runCli(process.argv.slice(2))
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  }
}

