import { AIHelperInterface, ToolDescriptor } from "./connector/interface";
import { OpenAIHelper } from "./connector/openai";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

type ToolResult = {
    name: string;
    arguments: any;
}

type ProcessResult = {
    message: string;
    tools: ToolResult[];
}

export class ChatProcessor {
    ai: AIHelperInterface;
    private mcp: Client;
    private tools: ToolDescriptor[] = [];

    constructor() {
        const openaiApiKey = process.env.OPENAI_API_KEY || '';
        const openaiBaseUrl = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
        const tools = process.env.OPENAI_MODEL_TOOLS || 'gemini-1.5-flash';
        const talk = process.env.OPENAI_MODEL_TALK || 'gemini-1.5-flash';

        this.mcp = new Client({ name: 'mcp-client-cli', version: '1.0.0' });
        this.ai = new OpenAIHelper(openaiBaseUrl, openaiApiKey, { tools, talk });
    }

    public async init(): Promise<void> {
        this.mcp.connect(new StdioClientTransport({ command: 'node dist/mcp/index.js' }));
        this.tools = (await this.mcp.listTools()).tools as ToolDescriptor[];
    }

    public async processMessage(
        sessionId: string, 
        message: string, 
        onStep?: (stepMessage: string) => Promise<void>
    ): Promise<ProcessResult> {
        const toolUsed: any[] = [];
        let currentInput = message;
        let turn = 0;
        const MAX_TURNS = 5;
    
        try {
            while (turn < MAX_TURNS) {
                const aiResponse = await this.ai.chatWithTools(sessionId, currentInput, this.tools);
                let toolCalls = aiResponse.toolCalls || [];
    
                // Тот самый костыль для JSON в тексте
                if (toolCalls.length === 0 && aiResponse.message.includes('{"type": "function"')) {
                    const matches = aiResponse.message.match(/\{"type":\s*"function"[\s\S]*?\}/g);
                    if (matches) {
                        toolCalls = matches.map(m => {
                            try {
                                const parsed = JSON.parse(m);
                                return {
                                    id: `manual-${Math.random().toString(36).substr(2, 9)}`,
                                    name: parsed.name,
                                    arguments: parsed.parameters || parsed.arguments
                                };
                            } catch { return null; }
                        }).filter(t => t !== null) as any[];
                    }
                }
    
                // Если вызовов нет — это финал
                if (toolCalls.length === 0) {
                    return { message: aiResponse.message, tools: toolUsed };
                }
    
                // Выполнение инструментов
                for (const tool of toolCalls) {
                    toolUsed.push(tool);
                    
                    // ОТПРАВКА ИНДИКАТОРА ШАГА В ТЕЛЕГРАМ
                    if (onStep) {
                        await onStep(`⚙️ *Выполняю действие:* \`${tool.name}\`...`);
                    }
    
                    const toolArguments = tool.arguments || {}; 
    
                    const mcpResult = await this.mcp.callTool({
                        name: tool.name,
                        arguments: toolArguments,
                    });
    
                    const flattened = (mcpResult.content as any[])
                        .map((item) => (item.type === 'text' ? item.text : JSON.stringify(item.resource?.data || '')))
                        .join('\n\n');
    
                    await this.ai.storeToolResult(sessionId, {
                        request: tool,
                        content: flattened,
                        structuredContent: {}
                    });
                }
    
                currentInput = "Результаты получены. Продолжай работу.";
                turn++;
            }
    
            const finalReply = await this.ai.simpleChat(sessionId, "Сформулируй итоговый ответ на основе проделанных действий.");
            return { message: finalReply, tools: toolUsed };
    
        } catch (error: any) {
            console.error("Детальная ошибка AI:", error.message);
            throw error;
        }
    }

    public async resetSession(sessionId: string): Promise<void> {
        await this.ai.resetSession(sessionId);
    }
}