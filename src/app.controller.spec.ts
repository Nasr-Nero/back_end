import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('US-01 Message d accueil de l API', () => {
  it('Given the application service, When the root endpoint is called, Then it returns the greeting', () => {
    const controller = new AppController(new AppService());

    const result = controller.getHello();

    expect(result).toBe('Hello World!');
  });
});
