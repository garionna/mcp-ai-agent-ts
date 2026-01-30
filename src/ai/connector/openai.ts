import { ChatCompletionMessageParam, ChatCompletionTool } from "openai/resources/index";
import { AIHelperInterface, ToolCallRequest, ToolCallResult, ToolDescriptor } from "./interface";
import OpenAI from "openai";
import { SessionStorage } from "./session-storage";

type Session = {
    messages: ChatCompletionMessageParam[];
    toolResult: Record<string, any>;
}

export class OpenAIHelper implements AIHelperInterface {
    protected session: SessionStorage<Session> = new SessionStorage<Session>(() => {
        return {
            // В инициализации session
            // В инициализации session
            messages: [
                { 
                    role: 'system', 
                    content: `You are a strict function-calling assistant. 
                            CRITICAL RULES:
                            1. NEVER invent, hallucinate or guess user data (names, years, etc.).
                            2. If the user's request is missing required parameters (like name or birthYear), you MUST NOT call the tool. Instead, ask the user to provide the missing information.
                            3. Only call a tool when you have 100% of the required data from the user's prompt.
                            4. Respond in Russian.`
                }
            ], toolResult: {}
            
        };
    });

    openai: OpenAI;

    constructor(
        baseURL: string,
        apiKey: string,        
        protected readonly models: {
            tools: string,
            talk: string
        }) {

            this.openai = new OpenAI({baseURL, apiKey});
    }

    async chatWithTools(sessionId: string, message: string, tools: ToolDescriptor[]): Promise<ToolCallRequest> {
        const session = this.session.get(sessionId);
        const openaiTools: ChatCompletionTool[] = tools.map((t: ToolDescriptor) => {
            return {
                type: 'function',
                function: {name: t.name, description: t.description, parameters: t.inputSchema}
            }
        });
        
        session.messages.push({
            role: 'user',
            content: message
        });

        console.log('Final URL check:', this.openai.baseURL); // Посмотрите, что выведет в консоль

        const response = await this.openai.chat.completions.create({
            tools: openaiTools,
            messages: session.messages,
            tool_choice: 'auto',
            model: this.models.tools,
            temperature: 0, // Добавьте это! Чем ниже число, тем меньше галлюцинаций с форматом
        });
       
        session.messages.push(response.choices[0].message)
        const toolCalls = response.choices[0].message.tool_calls ?? [];

        return {
            message: response.choices[0].message.content || '',
            toolCalls: toolCalls
            .filter((t): t is Extract<typeof t, { type: 'function' }> => t.type === "function")
            .map((t) => {
                let args = {};
                try {
                    args = JSON.parse(t.function.arguments || "{}");
                } catch (e) {
                    console.error(`❌ Ошибка парсинга аргументов для ${t.function.name}:`, t.function.arguments);
                    // Возвращаем пустые аргументы, чтобы программа не вылетала
                }
                return {
                    id: t.id,
                    name: t.function.name,
                    arguments: args
                };
            })
        };

    }

    async storeToolResult(sessionId: string, result: ToolCallResult): Promise<void> {
        const session  = this.session.get(sessionId);

        if (!result.request.id) {
            console.warn('Tool call without id', result);
            return;
        }

        session.toolResult[result.request.id] = result.content;
        session.messages.push({
            role: 'tool',
            tool_call_id: result.request.id,
            content: result.content
        })
    }

    async simpleChat(sessionId: string, message: string): Promise<string> {
        const session  = this.session.get(sessionId);

        session.messages.push({
            role: 'user',
            content: [{
                type: 'text',
                text: message
            }]
        });

        const response = await this.openai.chat.completions.create({
            model: this.models.talk,
            messages: session.messages,
            temperature: 0.7
        });

        const text = response.choices[0].message.content || '';
        session.messages.push(response.choices[0].message);
        return text;
    }

    async resetSession(sessionId: string): Promise<void> {
        // Вызываем метод reset, который вы уже написали в SessionStorage
        this.session.reset(sessionId); 
        
        console.log(`Сессия ${sessionId} была успешно сброшена.`);
    }
}