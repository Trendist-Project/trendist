import { Component, type ErrorInfo, type ReactNode } from 'react';
import { t } from '../i18n';

/** 화면을 그리다 예외가 나도 백지로 두지 않고, 다시 불러오기를 안내한다. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ui] render failed', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" style={{ padding: 24, textAlign: 'center' }}>
        <p>{t('app.crashed')}</p>
        <button type="button" onClick={() => location.reload()}>{t('app.reload')}</button>
      </div>
    );
  }
}
