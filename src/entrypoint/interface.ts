export interface AIEntryPointInterface {  
    run(): Promise<void> | void;  
    //console.log("Telegram mode started");
  }