import { UIComponent } from '@config-app-generator/shared';

export class ConfigService {
  private baseUrl: string;

  constructor(baseUrl: string = '') {
    this.baseUrl = baseUrl;
  }

  async fetchUIComponents(): Promise<UIComponent[]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/config-engine/sample`);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (result.success && result.data) {
        return result.data.ui || [];
      } else {
        throw new Error(result.error?.message || 'Failed to fetch UI components');
      }
    } catch (error) {
      console.error('Error fetching UI components:', error);
      throw error;
    }
  }

  async validateConfig(config: any): Promise<any> {
    try {
      const response = await fetch(`${this.baseUrl}/api/config-engine/validate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ config }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error validating config:', error);
      throw error;
    }
  }
}

export const configService = new ConfigService();
