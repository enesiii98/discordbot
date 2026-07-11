const fs = require('fs');
const path = require('path');

/**
 * Recursively loads all command modules under src/commands/.
 * Returns a Map keyed by command name -> { data, execute, autocomplete? }
 */
function loadCommands() {
  const commandsPath = path.join(__dirname, '..', 'commands');
  const commands = new Map();

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && entry.name.endsWith('.js')) {
        const command = require(fullPath);
        if (command?.data?.name && typeof command.execute === 'function') {
          commands.set(command.data.name, command);
        } else {
          console.warn(`[loadCommands] Skipping invalid command file: ${fullPath}`);
        }
      }
    }
  }

  walk(commandsPath);
  return commands;
}

module.exports = { loadCommands };
