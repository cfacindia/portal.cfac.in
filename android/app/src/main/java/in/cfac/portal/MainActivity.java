package in.cfac.portal;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    // ADD THIS ENTIRE BLOCK TO FIX THE BACK BUTTON
    @Override
    public void onBackPressed() {
        if (this.bridge != null && this.bridge.getWebView().canGoBack()) {
            this.bridge.getWebView().goBack(); // Goes back to the previous webpage
        } else {
            super.onBackPressed(); // Closes the app if they are on the home screen
        }
    }
    // END OF BACK BUTTON FIX

}
