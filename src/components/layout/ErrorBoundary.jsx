import { Component } from 'react';
import { ErrorState } from '@/components/ui/EmptyState';

export class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error(error, info.componentStack); }
  render() { return this.state.error ? <ErrorState error={this.state.error} /> : this.props.children; }
}
