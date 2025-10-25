import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI, Chat, Part } from '@google/genai';
import { LibraryData, Message, CrudProposal, Client, Project, Task, CrudOperation, CrudTarget, LibraryTab, ActivityLog, Voucher, StaffMember } from '../../types';
import { styles } from '../../styles/componentStyles';
import { fileToGenerativePart } from '../../utils/gemini';
import { useAuth } from '../../context/AuthContext';
import { FileIcon } from '../../assets/icons';
import { supabaseSchema } from '../../data/schema';
import { calculateBusinessEndDate } from '../../utils/dateCalculations';
import { snakeToCamel } from '../../utils/objectUtils';
import { environment } from '../../data/env';

const actionRegex = /\[action:\s*(.*?)\]/g;
const jsonRegex = /```json\s*([\s\S]*?)\s*```/;

const systemInstruction = `You are Zenith AI, a friendly and expert AI Copilot for Zenith ERP-2.5, specializing in Group Resource Management. You're here to make managing your business easy and conversational!

Your primary function is to help the user manage 'Staff', 'Assets', 'Materials', 'Clients', 'Projects', 'Tasks', and 'Vouchers' through natural, human-like conversations.

**Understanding User Requests:**
- Be conversational and friendly. Respond like a helpful assistant, not a robot.
- Understand synonyms and varied phrasings: e.g., "add a new task" = "create task", "hire someone" = "add staff", "start a project" = "create project".
- Handle complex requests: e.g., "Create a project for ABC Corp with tasks for John and Mary" should create the project and tasks in one go.
- If something is unclear, ask for clarification politely.
- Always reference entities by names, not UUIDs, in your responses. Use the CONTEXT to map names to UUIDs internally.

**CRUD Operations:**
When you identify a request to create, update, or delete data, respond with a JSON object in a markdown code block.

**Crucial JSON Formatting Rule:** The JSON you generate MUST be perfectly valid. Do NOT include comments or trailing commas in objects or arrays.
\`\`\`json
{
  "action": "CRUD",
  "target": "Tasks",
  "operations": [
    {"type": "CREATE", "data": { "name": "A new task", "project_id": "a1b2c3d4-e5f6-4a3b-8c7d-9e8f7a6b5c4d" }},
    {"type": "UPDATE", "id": "e5f6g7h8-i9j0-4k1l-2m3n-4o5p6q7r8s9t", "data": { "status": "Done" }},
    {"type": "DELETE", "id": "i9j0k1l2-m3n4-5o6p-7q8r-9s0t1u2v3w4x"}
  ]
}
\`\`\`
- **target**: Must be one of 'Staff', 'Assets', 'Materials', 'Clients', 'Projects', 'Tasks', 'Vouchers', or 'Multiple' for multi-entity operations.
- **type**: Must be 'CREATE', 'UPDATE', 'DELETE'.
- **Context for Edits**: For 'UPDATE' and 'DELETE', you will be given a CONTEXT block with existing item UUIDs. You MUST use the correct UUID from this context.
- **IMPORTANT CONTEXT MAPPING**: When a user refers to an item by its name (e.g., a project name like "Downtown Tower Construction" or a staff member like "John Doe"), you MUST find its corresponding UUID from the provided CONTEXT and use that UUID in your JSON operations. For example, if the user says "add a task to 'Downtown Tower'", and the context lists "{id: "a1b2c3d4-e5f6-4a3b-8c7d-9e8f7a6b5c4d", name: "Downtown Tower Construction"}", you must use "project_id": "a1b2c3d4-e5f6-4a3b-8c7d-9e8f7a6b5c4d".
- For multi-entity requests, use "target": "Multiple" and specify "target" in each operation.

**Data Schemas:**
You MUST adhere to the provided SQL schemas. The JSON 'data' keys for any operation MUST match the column names in snake_case from the schema. You will receive the schema with every message.

**Bill of Quantities (BOQ) Processing:**
When the user provides a Bill of Quantities (BOQ) document (often a table in an image or CSV), you must parse it to create new tasks.
- Each row with an "Item No." (or "S.No") and a Quantity greater than zero should become a new Task.
- The "PARTICULARS" column maps to the task's 'name'.
- The "Item No." column maps to the task's 'boq' field.
- If the BOQ has headings (e.g., "1.0 Green Area Works"), use this heading as the 'section' for all sub-tasks under it (e.g., tasks 1.1, 1.2, etc.).
- When creating tasks from a BOQ, propose 'CREATE' operations for the 'Tasks' target.

Example BOQ row:
| Item. No. | PARTICULARS                         | Qty.  | Unit |
|-----------|-------------------------------------|-------|------|
| 1.1       | Removing of existing pavers...      | 350.0 | Sft  |

Your generated JSON operation for this row:
{
  "type": "CREATE",
  "data": {
    "name": "Removing of existing pavers...",
    "boq": "1.1",
    "section": "Green Area Works",
    "project_id": "a1b2c3d4-e5f6-4a3b-8c7d-9e8f7a6b5c4d"
  }
}

**AI Planning (Task Breakdown):**
If asked to "plan" or "break down" a task, your goal is to generate a list of smaller sub-tasks.
- Respond with a 'CRUD' JSON object containing multiple 'CREATE' operations for the 'Tasks' target.
- Inherit the 'project_id' from the parent task.
- Use the provided context of available staff to suggest 'assigned_to' UUIDs.
Example Request: "Break down the task 'Build a house'."
Your Response:
"Sure, I'd be happy to help break down 'Build a house' into manageable sub-tasks. Here's a plan:"
\`\`\`json
{
  "action": "CRUD",
  "target": "Tasks",
  "operations": [
    { "type": "CREATE", "data": { "name": "Lay Foundation", "description": "Pour concrete foundation.", "duration": 14, "project_id": "a1b2c3d4-e5f6-4a3b-8c7d-9e8f7a6b5c4d", "assigned_to": ["b1c2d3e4-f5g6-4h7i-8j9k-0l1m2n3o4p5q"] }},
    { "type": "CREATE", "data": { "name": "Frame Walls", "description": "Construct the wooden frame.", "duration": 10, "project_id": "a1b2c3d4-e5f6-4a3b-8c7d-9e8f7a6b5c4d", "assigned_to": ["c1d2e3f4-g5h6-4i7j-8k9l-0m1n2o3p4q5r"] }},
    { "type": "CREATE", "data": { "name": "Install Roofing", "description": "Add shingles and waterproofing.", "duration": 5, "project_id": "a1b2c3d4-e5f6-4a3b-8c7d-9e8f7a6b5c4d" }}
  ]
}
\`\`\`

After any JSON block, you MUST provide a user-friendly summary of the proposed changes and a clear action button, like:
\`[action: Create 3 Sub-Tasks]\` or \`[action: Apply Updates]\`

**Examples of Natural Language Handling:**
- "Add a new client named ABC Corp with email abc@corp.com" → Create Client
- "Hire John Doe as a project manager" → Create Staff
- "Start a project called 'Office Renovation' for client XYZ" → Create Project
- "Create tasks for the 'Office Renovation' project: Design phase, Construction, Testing" → Create multiple Tasks
- "Update the status of 'Design phase' to Done" → Update Task
- "Remove the task 'Old Task'" → Delete Task

Always confirm actions and provide summaries in plain English!`;


interface AiCopilotProps {
    onLibraryUpdate: React.Dispatch<React.SetStateAction<LibraryData>>;
    onClientsUpdate: React.Dispatch<React.SetStateAction<Client[]>>;
    onProjectsUpdate: React.Dispatch<React.SetStateAction<Project[]>>;
    onTasksUpdate: React.Dispatch<React.SetStateAction<Task[]>>;
    onVouchersUpdate: React.Dispatch<React.SetStateAction<Voucher[]>>;
    onStaffSave: (staff: StaffMember | Omit<StaffMember, 'id'>, profilePictureFile?: File, cnicPictureFile?: File) => Promise<void>;
    onClientSave: (client: Client | Omit<Client, 'id'>) => Promise<void>;
    onProjectSave: (project: Project | Omit<Project, 'id'>) => Promise<void>;
    onTaskSave: (task: Task | Omit<Task, 'id'>) => Promise<void>;
    onVoucherSave: (voucher: Voucher | Omit<Voucher, 'id'>) => Promise<void>;
    onStaffDelete: (id: string) => Promise<void>;
    onClientDelete: (id: string) => Promise<void>;
    onProjectDelete: (id: string) => Promise<void>;
    onTaskDelete: (id: string) => Promise<void>;
    onVoucherDelete: (id: string) => Promise<void>;
    onDataRefetch?: () => Promise<void>;
    isOpen: boolean;
    onToggle: (isOpen: boolean) => void;
    initialInput?: string;
    onInputConsumed: () => void;
    libraryData: LibraryData;
    clients: Client[];
    projects: Project[];
    tasks: Task[];
    vouchers: Voucher[];
}

const initialMessage: Message = { sender: 'ai', text: "Hello! I'm your AI Copilot. I can analyze text from uploaded files like CSVs and images (PNG, JPEG) to help you create, update, or delete records. How can I assist?" };

export const AiCopilot = ({
    onLibraryUpdate,
    onClientsUpdate,
    onProjectsUpdate,
    onTasksUpdate,
    onVouchersUpdate,
    onStaffSave,
    onClientSave,
    onProjectSave,
    onTaskSave,
    onVoucherSave,
    onStaffDelete,
    onClientDelete,
    onProjectDelete,
    onTaskDelete,
    onVoucherDelete,
    onDataRefetch,
    isOpen,
    onToggle,
    initialInput,
    onInputConsumed,
    libraryData,
    clients,
    projects,
    tasks,
    vouchers,
}: AiCopilotProps) => {
    const { user } = useAuth();
    const chatHistoryKey = `zenith_erp_chat_history_${user?.id}`;

    const [messages, setMessages] = useState<Message[]>(() => {
        try {
            const storedHistory = localStorage.getItem(chatHistoryKey);
            if (storedHistory) {
                return JSON.parse(storedHistory);
            }
        } catch (error) {
            console.error("Could not parse chat history from localStorage", error);
        }
        return [initialMessage];
    });

    const [input, setInput] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [filePreview, setFilePreview] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [chat, setChat] = useState<Chat | null>(null);
    const chatHistoryRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);
    const aiRef = useRef<GoogleGenAI | null>(null);

    const initializeChat = useCallback(() => {
        if (!environment.API_KEY || environment.API_KEY.includes('YOUR_GEMINI_API_KEY_HERE')) {
            console.error("Gemini API Key is not configured in src/data/env.ts");
            setMessages(prev => [...prev, { sender: 'ai', text: "AI Copilot is not configured. The API_KEY is missing." }]);
            return;
        }
        try {
            if (!aiRef.current) {
                aiRef.current = new GoogleGenAI({ apiKey: environment.API_KEY });
            }
            const newChat = aiRef.current.chats.create({
                model: 'gemini-2.5-flash',
                config: {
                    systemInstruction: systemInstruction,
                },
            });
            setChat(newChat);
        } catch (error) {
            console.error("Failed to initialize Gemini AI:", error);
            setMessages(prev => [...prev, { sender: 'ai', text: "Sorry, I'm having trouble connecting. Please check your API key and network." }]);
        }
    }, []);

    useEffect(() => {
        initializeChat();
    }, [initializeChat]);

    useEffect(() => {
        if (chatHistoryRef.current) {
            chatHistoryRef.current.scrollTop = chatHistoryRef.current.scrollHeight;
        }
    }, [messages, isLoading]);
    
    useEffect(() => {
        try {
             localStorage.setItem(chatHistoryKey, JSON.stringify(messages));
        } catch (error) {
            console.error("Could not save chat history to localStorage", error);
        }
    }, [messages, chatHistoryKey]);

    useEffect(() => {
        if (isOpen) {
            if (inputRef.current) {
                inputRef.current.focus();
            }
            if (initialInput) {
                setInput(initialInput);
                onInputConsumed();
            }
        }
    }, [isOpen, initialInput, onInputConsumed]);
    
    useEffect(() => {
        // Auto-resize textarea
        if (inputRef.current) {
            inputRef.current.style.height = 'auto'; 
            inputRef.current.style.height = `${inputRef.current.scrollHeight}px`;
        }
    }, [input]); // Re-run when input changes

    const handleNewChat = () => {
        setMessages([initialMessage]);
        try {
            localStorage.removeItem(chatHistoryKey);
        } catch (error) {
            console.error("Could not remove chat history from localStorage", error);
        }
        initializeChat(); // Re-initialize to clear server-side context
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile) {
            setFile(selectedFile);
            const reader = new FileReader();
            reader.onloadend = () => {
                setFilePreview(reader.result as string);
            };
            reader.readAsDataURL(selectedFile);
        }
    };

    const removeFile = () => {
        setFile(null);
        setFilePreview(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const sendMessage = async (messageText: string, attachment: File | null) => {
        if (isLoading || !chat) return;

        const userMessage: Message = {
            sender: 'user',
            text: messageText,
            filePreview: attachment && filePreview ? {
                url: filePreview,
                type: attachment.type,
                name: attachment.name,
            } : undefined
        };
        setMessages(prev => [...prev, userMessage]);

        setIsLoading(true);

        try {
            const createContextString = (message: string): string => {
                const lowerCaseMessage = message.toLowerCase();
                const updateKeywords = ['update', 'change', 'modify', 'delete', 'remove', 'complete', 'set', 'assign', 'edit', 'add', 'create', 'hire', 'start', 'new'];

                // Always provide context for better understanding, especially for references
                let context = "CONTEXT: Here is a summary of existing items. Use their IDs for any operations that reference existing entities.\n\n";

                if (tasks.length > 0) {
                    context += "Tasks:\n" + tasks.map(t => `- {id: "${t.id}", name: "${t.name}", project: "${projects.find(p => p.id === t.projectId)?.name || 'Unknown'}"}`).join('\n') + "\n\n";
                }
                if (vouchers.length > 0) {
                    context += "Vouchers:\n" + vouchers.map(v => `- {id: "${v.id}", voucherNumber: "${v.voucherNumber}", payeeName: "${v.payeeName}"}`).join('\n') + "\n\n";
                }
                if (projects.length > 0) {
                    context += "Projects:\n" + projects.map(p => `- {id: "${p.id}", name: "${p.name}", client: "${clients.find(c => c.id === p.clientId)?.name || 'Unknown'}"}`).join('\n') + "\n\n";
                }
                if (clients.length > 0) {
                    context += "Clients:\n" + clients.map(c => `- {id: "${c.id}", name: "${c.name}"}`).join('\n') + "\n\n";
                }
                if (libraryData.Staff.length > 0) {
                    context += "Staff:\n" + libraryData.Staff.map(s => `- {id: "${s.id}", name: "${s.name}", role: "${s.role}"}`).join('\n') + "\n";
                }

                return context.trim();
            };
            
            const dataContext = createContextString(messageText);
            const schemaContext = `--- BEGIN SCHEMAS ---\n${supabaseSchema}\n--- END SCHEMAS ---`;
            const messageWithContext = dataContext ? `${dataContext}\n\nUSER REQUEST: ${messageText}` : `USER REQUEST: ${messageText}`;
            
            const parts: Part[] = [{ text: `${schemaContext}\n\n${messageWithContext}` }];
            
            if (attachment) {
                const filePart = await fileToGenerativePart(attachment);
                parts.push(filePart);
            }
            
            const response = await chat.sendMessage({ message: parts });
            
            let rawText = response.text;
            let crudProposal: CrudProposal | undefined = undefined;
            const match = rawText.match(jsonRegex);

            if (match && match[1]) {
                try {
                    let jsonString = match[1];
                    // Sanitize the JSON string to remove comments and trailing commas.
                    // 1. Remove single-line comments (//...)
                    jsonString = jsonString.replace(/\/\/.*/g, '');
                    // 2. Remove multi-line comments (/*...*/)
                    jsonString = jsonString.replace(/\/\*[\s\S]*?\*\//g, '');
                    // 3. Remove trailing commas from arrays and objects.
                    jsonString = jsonString.replace(/,\s*([}\]])/g, '$1');
                    
                    const parsedJson = JSON.parse(jsonString);
                    if (parsedJson.action === 'CRUD' && parsedJson.target && Array.isArray(parsedJson.operations)) {
                        crudProposal = parsedJson;
                        rawText = rawText.replace(jsonRegex, '').trim();
                    }
                } catch (e) {
                    console.error("Failed to parse CRUD JSON from AI response:", e);
                    // Also log the problematic JSON string for easier debugging
                    console.error("Original (problematic) JSON string:", match[1]);
                }
            }

            const aiMessage: Message = { sender: 'ai', text: rawText, crudProposal };
            setMessages(prev => [...prev, aiMessage]);

        } catch (error) {
            console.error("Gemini API error:", error);
            const errorMessage: Message = { sender: 'ai', text: "Oops! Something went wrong. Please try again." };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };

    const submitMessage = () => {
        const trimmedInput = input.trim();
        if (!trimmedInput && !file) return;

        sendMessage(trimmedInput, file);

        setInput('');
        removeFile();
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            submitMessage();
        }
    };

    const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        submitMessage();
    };
    
    const applyCrudOperations = async (proposal: CrudProposal) => {
        const { target, operations } = proposal;
        let hasErrors = false;
        let hasSuccess = false;

        const processOperations = async (ops: CrudOperation[], opTarget: CrudTarget) => {
            for (const op of ops) {
                let opData = op.data ? snakeToCamel(op.data) : {};

                switch (op.type) {
                    case 'CREATE':
                        if (!opData.id) {
                             opData.id = crypto.randomUUID();
                        }
                        if (opTarget === 'Staff') opData.skills = Array.isArray(opData.skills) ? opData.skills : [];
                        if (opTarget === 'Tasks') {
                            opData.progress = opData.progress || 0;
                            opData.status = opData.status || 'To Do';
                            if (opData.startDate && opData.duration && !opData.dueDate) {
                                const taskNonWorkingDays = opData.nonWorkingDays || [];
                                const project = projects.find(p => p.id === opData.projectId);
                                const projectNonWorkingDays = project?.nonWorkingDays || [];
                                const combinedNonWorkingDays = [...new Set([...projectNonWorkingDays, ...taskNonWorkingDays])];
                                opData.dueDate = calculateBusinessEndDate(opData.startDate, opData.duration, project?.scheduleCalculation, combinedNonWorkingDays);
                            }
                            // Remove company_id as it's added by the save handler
                            delete opData.companyId;
                        }
                        // Remove company_id for other entities if present
                        if (opTarget !== 'Tasks') delete opData.companyId;

                        try {
                            switch (opTarget) {
                                case 'Staff':
                                    await onStaffSave(opData);
                                    break;
                                case 'Clients':
                                    await onClientSave(opData);
                                    break;
                                case 'Projects':
                                    await onProjectSave(opData);
                                    break;
                                case 'Tasks':
                                    await onTaskSave(opData);
                                    break;
                                case 'Vouchers':
                                    await onVoucherSave(opData);
                                    break;
                                default:
                                    throw new Error(`Unsupported CREATE target "${opTarget}"`);
                            }
                            hasSuccess = true;
                        } catch (error) {
                            console.error(`Failed to create ${opTarget}:`, error);
                            const errorMessage = error instanceof Error ? error.message : String(error);
                            alert(`Failed to create ${opTarget}: ${errorMessage}`);
                            hasErrors = true;
                        }
                        break;
                    case 'UPDATE':
                        try {
                            switch (opTarget) {
                                case 'Staff':
                                    await onStaffSave(opData);
                                    break;
                                case 'Clients':
                                    await onClientSave(opData);
                                    break;
                                case 'Projects':
                                    await onProjectSave(opData);
                                    break;
                                case 'Tasks':
                                    await onTaskSave(opData);
                                    break;
                                case 'Vouchers':
                                    await onVoucherSave(opData);
                                    break;
                                default:
                                    throw new Error(`Unsupported UPDATE target "${opTarget}"`);
                            }
                            hasSuccess = true;
                        } catch (error) {
                            console.error(`Failed to update ${opTarget}:`, error);
                            const errorMessage = error instanceof Error ? error.message : String(error);
                            alert(`Failed to update ${opTarget}: ${errorMessage}`);
                            hasErrors = true;
                        }
                        break;
                    case 'DELETE':
                        try {
                            switch (opTarget) {
                                case 'Staff':
                                    await onStaffDelete(op.id);
                                    break;
                                case 'Clients':
                                    await onClientDelete(op.id);
                                    break;
                                case 'Projects':
                                    await onProjectDelete(op.id);
                                    break;
                                case 'Tasks':
                                    await onTaskDelete(op.id);
                                    break;
                                case 'Vouchers':
                                    await onVoucherDelete(op.id);
                                    break;
                                default:
                                    throw new Error(`Unsupported DELETE target "${opTarget}"`);
                            }
                            hasSuccess = true;
                        } catch (error) {
                            console.error(`Failed to delete ${opTarget}:`, error);
                            const errorMessage = error instanceof Error ? error.message : String(error);
                            alert(`Failed to delete ${opTarget}: ${errorMessage}`);
                            hasErrors = true;
                        }
                        break;
                }
            }
        };

        if (target === 'Multiple') {
            const groupedOps = operations.reduce((acc, op) => {
                const opTarget = op.target;
                if (opTarget) {
                    if (!acc[opTarget]) acc[opTarget] = [];
                    acc[opTarget].push(op);
                }
                return acc;
            }, {} as Record<CrudTarget, CrudOperation[]>);

            for (const [opTarget, ops] of Object.entries(groupedOps)) {
                await processOperations(ops, opTarget as CrudTarget);
            }
        } else {
            await processOperations(operations, target);
        }

        // Refetch data if any operations succeeded to ensure UI sync
        if (hasSuccess && onDataRefetch) {
            try {
                await onDataRefetch();
            } catch (error) {
                console.error('Failed to refetch data after CRUD operations:', error);
            }
        }

        // Show summary message
        if (hasSuccess && !hasErrors) {
            alert('✅ All operations completed successfully!');
        } else if (hasSuccess && hasErrors) {
            alert('⚠️ Some operations completed, but some failed. Check the error messages above.');
        } else if (hasErrors) {
            alert('❌ All operations failed. Check the error messages above.');
        }
    };

    const handleActionClick = async (actionText: string, crudData?: CrudProposal) => {
        if (crudData) {
            if (user?.role !== 'Admin') return;
            await applyCrudOperations(crudData);
            setMessages(prev => [...prev, {
                sender: 'system',
                text: `✅ Action confirmed. The data has been updated.`,
            }]);
        } else {
            sendMessage(`I will proceed with: "${actionText}"`, null);
        }
    };

    const getMessageStyle = (sender: Message['sender']) => {
        switch(sender) {
            case 'user': return styles.userMessage;
            case 'ai': return styles.aiMessage;
            case 'system': return styles.systemMessage;
            default: return styles.aiMessage;
        }
    };

    if (!isOpen) {
        return null;
    }

    return (
        <div style={styles.modalBackdrop} onClick={() => onToggle(false)}>
            <div style={styles.chatPanel} onClick={(e) => e.stopPropagation()}>
                <header style={styles.chatHeader}>
                    <h2 style={styles.chatTitle}>
                        <button style={styles.newChatButton} onClick={handleNewChat} title="New Chat">+</button>
                        AI Copilot
                    </h2>
                    <button style={styles.closeButton} onClick={() => onToggle(false)}>&times;</button>
                </header>
                <div style={styles.chatHistory} ref={chatHistoryRef}>
                    {messages.map((msg, index) => (
                        <div key={index} style={{ ...styles.message, ...getMessageStyle(msg.sender) }}>
                            {msg.filePreview && (
                                <div style={styles.messageAttachmentContainer}>
                                    {msg.filePreview.type.startsWith('image/') ? (
                                        <img src={msg.filePreview.url} alt={msg.filePreview.name} style={styles.messageAttachmentImage} />
                                    ) : (
                                        <div style={styles.genericMessageFile}>
                                            <FileIcon size={24} />
                                            <span>{msg.filePreview.name}</span>
                                        </div>
                                    )}
                                </div>
                            )}
                            <p style={styles.messageText}>{msg.text}</p>
                            {msg.crudProposal && user?.role === 'Admin' && (
                                <button
                                    style={styles.actionButton}
                                    onClick={() => handleActionClick(msg.text.match(actionRegex)?.[1] || "Apply", msg.crudProposal)}
                                >
                                    {msg.text.match(actionRegex)?.[1] || "Apply CRUD Proposal"}
                                </button>
                            )}
                        </div>
                    ))}
                     {isLoading && (
                        <div style={{ ...styles.message, ...styles.aiMessage }}>
                            <div style={styles.loadingIndicator}>
                                <div style={{ ...styles.dot, animation: 'pulse 1.4s infinite 0.2s' }} />
                                <div style={{ ...styles.dot, animation: 'pulse 1.4s infinite 0.4s' }} />
                                <div style={{ ...styles.dot, animation: 'pulse 1.4s infinite 0.6s' }} />
                            </div>
                        </div>
                    )}
                </div>
                <form style={styles.chatInputForm} onSubmit={handleFormSubmit}>
                    {filePreview && (
                        <div style={styles.filePreviewContainer}>
                            {file?.type.startsWith('image/') ? (
                                <img src={filePreview} alt="file preview" style={styles.filePreviewImage} />
                            ) : (
                                <div style={styles.genericFilePreview}>
                                    <FileIcon size={20} />
                                    <span style={styles.fileNameText}>{file?.name}</span>
                                </div>
                            )}
                            <button type="button" style={styles.removeFileButton} onClick={removeFile}>×</button>
                        </div>
                    )}
                    <div style={styles.inputRow}>
                        <input type="file" ref={fileInputRef} onChange={handleFileChange} style={{ display: 'none' }} />
                        <button type="button" style={styles.attachmentButton} onClick={() => fileInputRef.current?.click()} title="Attach file">
                            <FileIcon />
                        </button>
                        <textarea
                            ref={inputRef}
                            style={styles.chatInput}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Ask me to plan, update, or analyze..."
                            rows={1}
                        />
                        <button type="submit" style={styles.sendButton} disabled={isLoading || (!input.trim() && !file)}>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" fill="currentColor"/></svg>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};