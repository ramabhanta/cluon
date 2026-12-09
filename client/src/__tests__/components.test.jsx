import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import CluonLogo from '../components/CluonLogo';
import AuthGate from '../components/AuthGate';
import SettingsAbout from '../components/SettingsAbout';
import FinderAlertBanner from '../components/FinderAlertBanner';
import InterrogationModal from '../components/InterrogationModal';
import { DEFAULT_SETTINGS } from '../lib/constants';

describe('Cluon UI components & WCAG accessibility', () => {
  it('renders custom ClueOn logo with descriptive alt text', () => {
    render(<CluonLogo size={38} />);
    const logoImg = screen.getByAltText(/ClueOn — Autonomous Campus Lost & Found/i);
    expect(logoImg).toBeInTheDocument();
    expect(logoImg).toHaveAttribute('src', '/logo.png');
  });

  it('renders AuthGate Sign Up role pills and custom role input', () => {
    render(<AuthGate onAuthenticated={vi.fn()} addToast={vi.fn()} />);

    expect(
      screen.getAllByRole('button', { name: /One-Click Judge Demo Access/i }).length
    ).toBeGreaterThanOrEqual(1);
    fireEvent.click(screen.getByRole('button', { name: /Sign Up/i }));

    expect(screen.getByLabelText(/Full Name \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Phone Number \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email ID \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Password \*/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Other \(Enter Manually\)/i }));
    expect(screen.getByPlaceholderText(/Enter custom role/i)).toBeInTheDocument();
  });

  it('renders SettingsAbout switches and Developer Card without exposing raw phone text', () => {
    const onUpdateSettings = vi.fn();
    render(
      <SettingsAbout
        settings={DEFAULT_SETTINGS}
        onUpdateSettings={onUpdateSettings}
        onResetDemo={vi.fn()}
        seeding={false}
        dbMode="local-fallback"
        addToast={vi.fn()}
      />
    );

    const switches = screen.getAllByRole('switch');
    expect(switches.length).toBe(3);
    fireEvent.click(switches[0]);
    expect(onUpdateSettings).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /About Cluon/i }));
    expect(screen.getByText(/Vinay Kumar BM/i)).toBeInTheDocument();

    const callLink = screen.getByRole('link', { name: /Call Now/i });
    const waLink = screen.getByRole('link', { name: /WhatsApp Message/i });
    expect(callLink).toHaveAttribute('href', 'tel:+918073538499');
    expect(waLink).toHaveAttribute('href', expect.stringContaining('https://wa.me/918073538499'));

    // Ensure raw developer phone number is never displayed visibly in text
    expect(document.body.textContent).not.toContain('8073538499');
  });

  it('renders FinderAlertBanner with verified owner info and direct dial link', () => {
    render(
      <FinderAlertBanner
        alerts={[
          {
            id: 'a1',
            claimant_name: 'Riya Kulkarni',
            claimant_role: 'Student',
            claimant_phone: '+91 98490 55443',
            recovery_code: 'CLN-517284',
            found_item: { title: 'Belkin Charger', location: 'Tech Labs' },
          },
        ]}
      />
    );

    expect(screen.getByText(/Owner Verified Alert!/i)).toBeInTheDocument();
    expect(screen.getByText(/Riya Kulkarni/i)).toBeInTheDocument();
    const callOwner = screen.getByRole('link', { name: /Call Verified Owner/i });
    expect(callOwner).toHaveAttribute('href', 'tel:+919849055443');
  });

  it('displays Tier B High-Value Protection in InterrogationModal for costly items', () => {
    render(
      <InterrogationModal
        isOpen={true}
        target={{
          foundItem: {
            id: 'item-1',
            title: 'MacBook Pro 14"',
            category: 'Electronics',
            location: 'Central Library',
            image_url: '/logo.png',
          },
          questions: ['Q1?', 'Q2?'],
        }}
        onClose={vi.fn()}
        userEmail="demo.judge@bestiu.edu.in"
        userProfile={{ fullName: 'Vinay Kumar', phone: '+91 9876543210', role: 'Student' }}
        onVerifiedSuccess={vi.fn()}
        addToast={vi.fn()}
      />
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/High-Value Asset Protection Active/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Other \/ Bill Proof/i })).toBeInTheDocument();
  });
});
