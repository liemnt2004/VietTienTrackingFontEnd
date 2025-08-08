import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Box, Text, Button } from 'zmp-ui';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <Box 
          style={{ 
            padding: '20px', 
            textAlign: 'center',
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center'
          }}
        >
          <Text size="large" style={{ marginBottom: '16px', color: '#ff4757' }}>
            Oops! Có lỗi xảy ra
          </Text>
          <Text style={{ marginBottom: '20px', color: '#666' }}>
            Ứng dụng gặp sự cố không mong muốn. Vui lòng thử lại.
          </Text>
          {this.state.error && (
            <Text size="small" style={{ 
              marginBottom: '20px', 
              color: '#999',
              fontFamily: 'monospace',
              wordBreak: 'break-all'
            }}>
              {this.state.error.message}
            </Text>
          )}
          <Button onClick={this.handleReload} type="primary">
            Tải lại ứng dụng
          </Button>
        </Box>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
