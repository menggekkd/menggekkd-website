import { describe, expect, it } from 'vitest'
import {
  buildD1MigrationCommands,
  formatMigrationCommand,
} from './d1-migrate.mjs'

describe('D1 migration command builder', () => {
  it('plans local migration commands by default', () => {
    const commands = buildD1MigrationCommands({
      migrations: ['0001_initial.sql'],
    })

    expect(commands).toEqual([{
      cwd: 'worker',
      args: [
        'd1',
        'execute',
        'menggekkd-db',
        '--local',
        '--file',
        'migrations/0001_initial.sql',
      ],
    }])
    expect(formatMigrationCommand(commands[0]))
      .toBe('cd worker && wrangler d1 execute menggekkd-db --local --file migrations/0001_initial.sql')
  })

  it('requires an explicit remote flag for remote migrations', () => {
    const commands = buildD1MigrationCommands({
      migrations: ['0001_initial.sql'],
      remote: true,
    })

    expect(commands[0].args).toContain('--remote')
    expect(commands[0].args).not.toContain('--local')
  })
})
