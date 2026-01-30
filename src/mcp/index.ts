import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";  
import { z } from "zod";  
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";  
import { EmailService } from "../services/EmailSevice";
import { UserService } from "../services/UserServise";

const server = new McpServer({
    name: "demo-server",
    version: "1.0.0"
});

const email = new EmailService();
const userService = new UserService();

server.registerTool('send_message', {
    title: 'Send message',
    description: 'This tool allow to send a message. Text of message have to be been.',
    inputSchema: {
        text: z.string(),
    },
}, async (req: { text: string }) => {
    await email.saveEmail(req.text);
    return {
      content: [{
        type: 'text',
        text: `Message ${req.text} was sent`
      }]  
    };
});

server.registerTool(  
    'create_user',  
    {  
      title: 'Create a new user in the database with name and birth year',  
      description: 'REQUIRED: You MUST ask the user for their name and birth year before calling this tool. DO NOT invent or hallucinate user data. If the user just says "create a user", respond by asking for the missing name and year.',  
      inputSchema: {  
        name: z.string().describe("Real user name provided by the human"),  
        birthYear: z.number().describe("Real birth year provided by the human"),
      },  
    },  
    async (req) => {  
      await userService.addUser({  
        name: req.name,  
        birthYear: req.birthYear  
      });  
    
      return {  
        content: [  
          {  
            type: 'text',  
            text: `Пользователь ${req.name} успешно создан.`,  
          },  
        ],  
      };  
    }  
  );  
    
  // 📌 Инструмент: users-list
  
server.registerTool(  
    'users_list',  
    {  
      title: 'Получение списка пользователей',  
      description: 'Возвращает список пользователей со всеми полями',  
      outputSchema: {  
        elements: z.array(  
          z.object({  
            name: z.string(),  
            birthYear: z.number(),  
          })  
        ),  
      },  
    },  
    async () => {  
      let elements = await userService.getUsers();  
      return {  
        structuredContent: {  
          elements: elements,  
        },  
        content: [  
          {  
            type: 'text',  
            text: elements.map((u) => `${u.name} (${u.birthYear})`).join(', ') || 'Нет пользователей',  
          },  
        ],  
      };  
    }  
  );  
    
  server.registerTool(  
    'user_count',  
    {  
      title: 'Получить количество пользователей старше переданного возраста',  
      description: 'Возвращает количество пользователей. Если этот инструмент вызывается,' +  
        ' то он должен вернуть количество пользователей в системе и это число точно нужно передать пользователю.' +  
        'Если возраст не был передан, то подставить 0',  
      inputSchema: {  
        age: z.number().optional().default(0),  
      },  
    },  
    async (req) => {  
      const users = await userService.countUsersOlderThan(req.age);  
      return {  
        content: [{type: 'text', text: String(users)}],  
      };  
    }  
  );  


  // 📌 Инструмент: delete_user
server.registerTool(
  'delete_user',
  {
    title: 'Удалить пользователя',
    description: 'Удаляет пользователя из базы по его имени. Используй это, если пользователь просит кого-то удалить.',
    inputSchema: {
      name: z.string().describe("Имя пользователя для удаления"),
    },
  },
  async (req) => {
    // ВАЖНО: Убедись, что в UserService есть метод deleteUser(name)
    await userService.deleteUser(req.name); 
    return {
      content: [{ type: 'text', text: `Пользователь ${req.name} был удален.` }],
    };
  }
);


// В index.ts
server.registerTool(
  'delete_user_strict',
  {
    title: 'Удалить конкретного пользователя',
    description: 'Удаляет пользователя, у которого СОВПАДАЮТ и имя, и год рождения. Используй это для точного удаления.',
    inputSchema: {
      name: z.string().describe("Имя пользователя"),
      birthYear: z.number().describe("Год рождения"),
    },
  },
  async (req) => {
    await userService.deleteUserStrict(req.name, req.birthYear); 
    return {
      content: [{ type: 'text', text: `Пользователь ${req.name} (${req.birthYear}) удален.` }],
    };
  }
);

// Инструмент для удаления всех по году рождения
server.registerTool(
  'delete_users_by_year',
  {
    title: 'Удалить всех пользователей по году рождения',
    description: 'Удаляет ВСЕХ пользователей, родившихся в указанном году.',
    inputSchema: {
      birthYear: z.number().describe("Год рождения"),
    },
  },
  async (req) => {
    await userService.deleteByYear(req.birthYear);
    return {
      content: [{ type: 'text', text: `Все пользователи ${req.birthYear} года рождения удалены.` }],
    };
  }
);

// 📌 Инструмент: clear_users
server.registerTool(
  'clear_users',
  {
    title: 'Очистить всех пользователей',
    description: 'Полностью удаляет ВСЕХ пользователей из системы.',
    inputSchema: {}, // Параметры не нужны
  },
  async () => {
    // ВАЖНО: Убедись, что в UserService есть метод clearAll()
    await userService.clearAll();
    return {
      content: [{ type: 'text', text: `Список пользователей полностью очищен.` }],
    };
  }
);
    
  // Получаем команду через stdio, выполняем её и отдаем ответ  

const transport = new StdioServerTransport();
server.connect(transport);