import { Context, Telegraf } from "telegraf";
import { ChatProcessor } from "../ai/processor";
import { AIEntryPointInterface } from "./interface";

export class TelegramEntryPoint implements AIEntryPointInterface {
    constructor(private readonly processor: ChatProcessor) { }

    async run(): Promise<void> {
        const TELEGRAM_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
        if (!TELEGRAM_TOKEN) {
            console.error('❌ Ошибка: TELEGRAM_BOT_TOKEN не найден');
            return;
        }

        const bot = new Telegraf(TELEGRAM_TOKEN);

        bot.help((ctx) => this.helpReply(ctx));
        bot.start((ctx) => this.helpReply(ctx));

        bot.command('reset', async (ctx: Context) => {
            await this.processor.resetSession(ctx.chat!.id.toString());
            await ctx.reply('✅ История диалога сброшена.');
        });

        bot.on('text', async (ctx) => {
          const text = ctx.message.text;
          const sessionId = ctx.chat.id.toString();
      
          try {
              // Вызываем процесс и передаем коллбэк для шагов
              const response = await this.processor.processMessage(
                  sessionId, 
                  text, 
                  async (stepDescription) => {
                      // Отправляем промежуточное сообщение о работе
                      await ctx.reply(stepDescription, { parse_mode: 'Markdown' });
                  }
              );
      
              // Финальный ответ
              await ctx.reply(response.message, { parse_mode: 'Markdown' });
      
          } catch (error: any) {
              console.error(error);
              await ctx.reply(`❌ *Ошибка:* ${error.message}`, { parse_mode: 'Markdown' });
          }
      });

        await bot.telegram.setMyCommands([
            { command: '/reset', description: 'Сбросить историю' },
            { command: '/help', description: 'Помощь' }
        ]);

        process.once('SIGINT', () => bot.stop('SIGINT'));
        process.once('SIGTERM', () => bot.stop('SIGTERM'));

        console.log('⏳ Подключение к Telegram...');
        await bot.launch();
        console.log('✅ Telegram bot started!');
    }

    async helpReply(ctx: Context): Promise<void> {
        await ctx.reply('Привет! Я автономный ИИ-помощник. Я могу выполнять задачи и использовать инструменты. Просто напиши, что нужно сделать!');
    }
}