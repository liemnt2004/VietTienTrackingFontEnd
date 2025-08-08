import React from "react";
import { App, ZMPRouter, AnimationRoutes, Route } from "zmp-ui";
import { RecoilRoot } from "recoil";
import HomePage from "../pages";
import OrderDetailPage from "../pages/order-detail";

const MyApp: React.FC = () => {
  return (
    <RecoilRoot>
      <App>
        <ZMPRouter>
          <AnimationRoutes>
            <Route path="/" element={<HomePage />} />
            <Route path="/order/:orderId" element={<OrderDetailPage />} />
          </AnimationRoutes>
        </ZMPRouter>
      </App>
    </RecoilRoot>
  );
};

export default MyApp;
