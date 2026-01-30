import fs from 'fs/promises';
import path from 'path'; 


type User = {
    name: string;
    birthYear: number;
};

export class UserService {
    private filePath: string;


    constructor() {
        this.filePath = path.resolve(process.cwd(), 'dist/data/users.json');
    }

    private async loadUsers(): Promise<User[]> {
        try {            
            const data = await fs.readFile(this.filePath, 'utf-8');
            return JSON.parse(data) as User[];
        } catch {
            return [];
        }
    }

    private async saveUsers(users: User[]): Promise<void> {
        console.log(`💾 Запись в файл: ${users.length} пользователей...`);
        await fs.writeFile(this.filePath, JSON.stringify(users, null, 2), 'utf-8');
    } 

    async addUser(user: User): Promise<void> {
        const users = await this.loadUsers();
        users.push(user);
        await this.saveUsers(users);
    }

    async getUsers(): Promise<User[]> {
        return this.loadUsers();
    }

    async countUsersOlderThan(age: number): Promise<number> {
        const users = await this.loadUsers();
        const currentYear = new Date().getFullYear();
        return users.filter((user: User) => currentYear - user.birthYear > age).length;
    }

    async deleteUser(name: string): Promise<User[]> {
        const users = await this.loadUsers();
        // Оставляем только тех, чье имя НЕ совпадает с удаляемым
        const filteredUsers = users.filter(user => user.name.toLowerCase() !== name.toLowerCase());
        
        await this.saveUsers(filteredUsers);
        return filteredUsers;
    }

    async deleteUserStrict(name: string, birthYear: number): Promise<void> {
        const users = await this.loadUsers();
        
        // Оставляем только тех, кто НЕ подходит под ОБА критерия одновременно
        const filtered = users.filter(u => 
            !(u.name.toLowerCase() === name.toLowerCase() && u.birthYear === birthYear)
        );
    
        // ВАЖНО: Без этой строки файл не изменится!
        await this.saveUsers(filtered); 
        console.log(`Файл обновлен: удален ${name} ${birthYear}`);
    }
    
    async deleteByYear(birthYear: number): Promise<void> {
        const users = await this.loadUsers();
        
        // Оставляем только тех, чей год рождения НЕ равен указанному
        const filtered = users.filter(u => u.birthYear !== birthYear);
    
        // Снова сохраняем результат в файл
        await this.saveUsers(filtered);
        console.log(`Файл обновлен: удалены все пользователи ${birthYear} года`);
    }

    async clearAll(): Promise<User[]> {
        // Просто перезаписываем файл пустым массивом
        const emptyList: User[] = [];
        await this.saveUsers(emptyList);
        return emptyList;
    }
}