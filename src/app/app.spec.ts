import { provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular/zoneless';
import { App } from './app';

describe('App', () => {
  it('renders the page heading inside the main landmark', async () => {
    await render(App, { providers: [provideRouter([])] });

    const heading = screen.getByRole('heading', { level: 1, name: 'Underwriting Workbench' });
    expect(screen.getByRole('main')).toContainElement(heading);
  });
});
