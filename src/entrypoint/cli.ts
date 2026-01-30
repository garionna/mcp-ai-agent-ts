import { ChatProcessor } from "../ai/processor";
import { AIEntryPointInterface } from "./interface";
import readline from 'readline';
import { stdin, stdout } from 'process';

export class CLIEntryPoint implements AIEntryPointInterface {  

  constructor(private readonly processor: ChatProcessor) {}

  async run(): Promise<void> {  

    const SESSION_ID = 'cli-session';  
    console.log("CLI mode started");  

    // Здесь будет логика CLI  
    const rl = readline.createInterface({ 
      input: stdin, 
      output: stdout
    });  

    const question = (prompt: string): Promise<string> => {
      return new Promise((resolve) => {
        rl.question(prompt, resolve);
      });
    };

    while (true) {  
      const query = await question('\n🗣️  Ваш запрос: ');  
      if (query.trim().toLowerCase() === 'exit') {  
        console.log('👋 До свидания!');  
          rl.close();  
          process.exit(0);  
       }  

      const start = Date.now();  
      console.log('🤖 Думаю...');  
      
      const response = await this.processor.processMessage(SESSION_ID, query);  
      const end = Date.now();  
      const durationSec = ((end - start) / 1000).toFixed(2);  
      
      console.log(`\n🤖 AI (${durationSec} сек):\n${response.message}`);  
      
      if (response.tools.length > 0) {  
        console.log(`🛠️  Использованные инструменты:`);  
        response.tools.forEach((tool, i) => {  
          console.log(`  ${i + 1}. ${tool.name} ${JSON.stringify(tool.arguments)}`);  
      });  
      }  
    }  
 }
}