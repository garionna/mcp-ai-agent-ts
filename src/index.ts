import { EntryPointSelector } from "./entrypoint/selector";
import { AIEntryPointInterface } from "./entrypoint/interface";
import 'dotenv/config';


console.log('🚀 Инициализация селектора...'); // Добавьте это

EntryPointSelector().then(async (entryPoint : AIEntryPointInterface) => {
    console.log('✅ Селектор готов, запускаем run()...');
    await entryPoint.run();
}).catch((error : Error) => {
    console.error('❌ Критическая ошибка:', error);
    process.exit(1);
});
