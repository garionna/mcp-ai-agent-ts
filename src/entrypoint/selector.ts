import { ChatProcessor } from "../ai/processor";
import { CLIEntryPoint } from "./cli";
import { AIEntryPointInterface } from "./interface";
import { TelegramEntryPoint } from "./telegram";

export async function EntryPointSelector(): Promise<AIEntryPointInterface> {
    const args = process.argv.slice(2);
    const processor = new ChatProcessor();
    await processor.init();
    
    if (args.includes('--cli')) {
        return new CLIEntryPoint(processor);
    } else if (args.includes('--telegram')) {
               return new TelegramEntryPoint(processor);
    }
    throw new Error('Invalid entry point');
}