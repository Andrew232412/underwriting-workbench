import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular/zoneless';
import { MainNav } from './main-nav';

@Component({ template: '' })
class Blank {}

describe('MainNav', () => {
  it('lists every section and marks the current page for assistive technology', async () => {
    const { fixture } = await render(MainNav, {
      providers: [provideRouter([{ path: '**', component: Blank }])],
    });

    await TestBed.inject(Router).navigateByUrl('/accounts');
    await fixture.whenStable();

    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(nav).toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(7);
    expect(screen.getByRole('link', { name: 'Accounts' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current');
  });
});
