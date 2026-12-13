
import fs from "node:fs/promises";
import path from "node:path";
import fg from "fast-glob";

const PROJECTS_ROOT = path.resolve(
  process.cwd(),
  process.env.PROJECTS_DIRECTORY || "projects"
);

function validateProjectId(projectId: string): void {
  if (!/^[a-zA-Z0-9_-]{1,60}$/.test(projectId)) {
    throw new Error("Invalid project ID.");
  }
}

function resolveProjectPath(projectId: string, filePath = ""): string {
  validateProjectId(projectId);

  if (path.isAbsolute(filePath)) {
    throw new Error("Absolute paths are not allowed.");
  }

  const projectRoot = path.resolve(PROJECTS_ROOT, projectId);
  const target = path.resolve(projectRoot, filePath || ".");

  if (target !== projectRoot && !target.startsWith(projectRoot + path.sep)) {
    throw new Error("Path is outside the project directory.");
  }

  return target;
}

export async function createProject(projectId: string) {
  const projectRoot = resolveProjectPath(projectId);
  await fs.mkdir(projectRoot, { recursive: true });

  return {
    success: true,
    projectId,
    message: "Project directory is ready."
  };
}

export async function listProjectFiles(projectId: string) {
  const projectRoot = resolveProjectPath(projectId);
  await fs.mkdir(projectRoot, { recursive: true });

  const files = await fg("**/*", {
    cwd: projectRoot,
    onlyFiles: true,
    dot: false,
    ignore: ["node_modules/**", ".git/**", "dist/**"]
  });

  return files.sort();
}

export async function readProjectFile(
  projectId: string,
  filePath: string
) {
  const target = resolveProjectPath(projectId, filePath);
  const stats = await fs.stat(target);

  if (!stats.isFile()) {
    throw new Error("The requested path is not a file.");
  }

  if (stats.size > 1024 * 1024) {
    throw new Error("Files larger than 1 MB cannot be read by this tool.");
  }

  return await fs.readFile(target, "utf8");
}

export async function writeProjectFile(
  projectId: string,
  filePath: string,
  content: string
) {
  if (!filePath || filePath.trim().length === 0) {
    throw new Error("A file path is required.");
  }

  if (Buffer.byteLength(content, "utf8") > 1024 * 1024) {
    throw new Error("Files larger than 1 MB cannot be written by this tool.");
  }

  const target = resolveProjectPath(projectId, filePath);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, content, "utf8");

  return {
    success: true,
    path: filePath,
    message: "File saved successfully."
  };
}
