import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { parse } from '@iarna/toml';

export interface CodexModelSettings {
  readonly model?: string;
  readonly reasoningEffort?: string;
}

export type CodexModelSettingsPatch = Partial<Record<
  'CODEX_MODEL' | 'CODEX_REASONING_EFFORT',
  string
>>;

export class CodexConfigImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CodexConfigImportError';
  }
}

function readOptionalString(
  value: unknown,
  label: string,
  maxLength: number,
  pattern?: RegExp,
): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || value.length === 0 || value.length > maxLength || (pattern && !pattern.test(value))) {
    throw new CodexConfigImportError(`Codex 配置中的${label}不是有效值。`);
  }
  return value;
}

/**
 * Extract only the two non-secret top-level settings OpenChatCut is allowed to
 * reuse. The complete TOML file is deliberately never returned to the caller.
 */
export function parseCodexModelSettings(text: string): CodexModelSettings {
  let raw: unknown;
  try {
    raw = parse(text);
  } catch {
    throw new CodexConfigImportError('无法读取 Codex 配置文件。');
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new CodexConfigImportError('无法读取 Codex 配置文件。');
  }
  const config = raw as Record<string, unknown>;
  const model = readOptionalString(config.model, '模型', 256);
  const reasoningEffort = readOptionalString(
    config.model_reasoning_effort,
    '推理强度',
    64,
    /^[A-Za-z0-9_-]+$/,
  );
  if (!model && !reasoningEffort) {
    throw new CodexConfigImportError('当前 Codex 配置没有可导入的模型设置。');
  }
  return { ...(model ? { model } : {}), ...(reasoningEffort ? { reasoningEffort } : {}) };
}

/** Reads the current user profile without exposing the local path to the UI. */
export async function readUserCodexConfig(): Promise<string> {
  try {
    return await readFile(join(homedir(), '.codex', 'config.toml'), 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new CodexConfigImportError('未找到当前用户的 Codex 配置文件。');
    }
    throw new CodexConfigImportError('无法读取 Codex 配置文件。');
  }
}

export async function previewCodexModelSettings(
  readConfig: () => Promise<string> = readUserCodexConfig,
): Promise<CodexModelSettings> {
  return parseCodexModelSettings(await readConfig());
}

export async function importCodexModelSettings(
  readConfig: () => Promise<string>,
  apply: (patch: CodexModelSettingsPatch) => Promise<void>,
): Promise<CodexModelSettings> {
  const settings = await previewCodexModelSettings(readConfig);
  const patch: CodexModelSettingsPatch = {
    ...(settings.model ? { CODEX_MODEL: settings.model } : {}),
    ...(settings.reasoningEffort ? { CODEX_REASONING_EFFORT: settings.reasoningEffort } : {}),
  };
  await apply(patch);
  return settings;
}
