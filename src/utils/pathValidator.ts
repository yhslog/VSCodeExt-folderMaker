import * as path from "path";

/**
 * PathValidator - Validates and sanitizes file paths for security
 *
 * Protects against:
 * - Path traversal attacks (../)
 * - Absolute path injection
 * - Invalid filesystem characters
 * - Reserved system names (Windows)
 */
export class PathValidator {
  // eslint-disable-next-line no-control-regex
  private static readonly INVALID_CHARS = /[<>:"|?*\x00-\x1F]/;
  private static readonly RESERVED_NAMES =
    /^(CON|PRN|AUX|NUL|COM[0-9]|LPT[0-9])(\.|$)/i;
  private static readonly MAX_PATH_LENGTH = 255;

  /**
   * @param pathImpl - Path implementation to use. Defaults to the platform's
   *   `path`; tests pass `path.win32` or `path.posix` to check other platforms.
   */
  constructor(private readonly pathImpl: path.PlatformPath = path) {}

  /**
   * Validates a folder name for safety
   * @param folderName - User-provided folder name
   * @returns Error message if invalid, undefined if valid
   */
  validateFolderName(folderName: string): string | undefined {
    if (!folderName || folderName.trim() === "") {
      return "Folder name cannot be empty";
    }

    const trimmed = folderName.trim();

    // Prevent path traversal
    if (trimmed.includes("..")) {
      return 'Folder name cannot contain ".."';
    }

    // Prevent absolute paths
    if (this.pathImpl.isAbsolute(trimmed)) {
      return "Folder name cannot be an absolute path";
    }

    // Prevent path separators
    if (trimmed.includes("/") || trimmed.includes("\\")) {
      return "Folder name cannot contain path separators (/ or \\)";
    }

    // Check for invalid filesystem characters
    if (PathValidator.INVALID_CHARS.test(trimmed)) {
      return 'Folder name contains invalid characters: < > : " | ? *';
    }

    // Check reserved names (Windows)
    if (PathValidator.RESERVED_NAMES.test(trimmed)) {
      return "This is a reserved system folder name";
    }

    // Check length
    if (Buffer.byteLength(trimmed, "utf8") > PathValidator.MAX_PATH_LENGTH) {
      return `Folder name too long (max ${PathValidator.MAX_PATH_LENGTH} bytes)`;
    }

    // Prevent leading/trailing dots or spaces (Windows issues)
    if (
      trimmed.startsWith(".") ||
      trimmed.startsWith(" ") ||
      trimmed.endsWith(".") ||
      trimmed.endsWith(" ")
    ) {
      return "Folder name cannot start or end with dots or spaces";
    }

    return undefined;
  }

  /**
   * Sanitizes a relative path by dropping segments that could leave the
   * target directory or that carry no name.
   *
   * Splits on both `/` and `\\`, then removes empty, `.` and `..` segments.
   * Dots inside a name (e.g. `a..b.ts`) are kept. The result can be an empty
   * string; callers must treat that as an invalid path.
   *
   * @param relativePath - Template path with variables substituted
   * @returns Sanitized path joined with the platform separator
   */
  sanitizePath(relativePath: string): string {
    return relativePath
      .split(/[/\\]+/)
      .filter((segment) => segment && segment !== "." && segment !== "..")
      .join(this.pathImpl.sep);
  }

  /**
   * Verifies that a resolved path is the target directory or inside it
   * @param resolvedPath - Absolute path after resolution
   * @param targetRoot - Target directory that should contain the path
   * @returns true if safe, false if path escapes target
   */
  isSafe(resolvedPath: string, targetRoot: string): boolean {
    const p = this.pathImpl;
    // path.relative also handles case-insensitive comparison on Windows
    const relative = p.relative(p.resolve(targetRoot), p.resolve(resolvedPath));

    if (relative === "") {
      return true;
    }

    return (
      relative !== ".." &&
      !relative.startsWith(".." + p.sep) &&
      !p.isAbsolute(relative)
    );
  }
}
