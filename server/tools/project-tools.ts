
import { FunctionTool } from "@google/adk";
import { z } from "zod";

import {
  createProject,
  listProjectFiles,
  readProjectFile,
  writeProjectFile
} from "../services/project-files.js";

export function createProjectTools(projectId: string) {
  const createProjectTool = new FunctionTool({
    name: "create_project",
    description: "Creates or initializes the selected project directory.",
    parameters: z.object({}),
    execute: async () => {
      return await createProject(projectId);
    }
  });

  const listFilesTool = new FunctionTool({
    name: "list_project_files",
    description: "Lists all files in the selected project.",
    parameters: z.object({}),
    execute: async () => {
      const files = await listProjectFiles(projectId);
      return { success: true, files };
    }
  });

  const readFileTool = new FunctionTool({
    name: "read_project_file",
    description: "Reads a UTF-8 text file from the selected project.",
    parameters: z.object({
      path: z.string().describe("Relative path of the file inside the project.")
    }),
    execute: async ({ path }) => {
      const content = await readProjectFile(projectId, path);
      return { success: true, path, content };
    }
  });

  const writeFileTool = new FunctionTool({
    name: "write_project_file",
    description: "Creates or replaces a UTF-8 text file inside the selected project.",
    parameters: z.object({
      path: z.string().describe("Relative file path inside the project."),
      content: z.string().describe("Complete text content to save.")
    }),
    execute: async ({ path, content }) => {
      return await writeProjectFile(projectId, path, content);
    }
  });

  return [
    createProjectTool,
    listFilesTool,
    readFileTool,
    writeFileTool
  ];
}

