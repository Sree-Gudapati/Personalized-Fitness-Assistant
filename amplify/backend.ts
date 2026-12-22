import { defineBackend } from "@aws-amplify/backend";
import { data } from "./data/resource";
import { PolicyStatement } from "aws-cdk-lib/aws-iam";
import { auth } from "./auth/resource";
import { CfnFunction } from "aws-cdk-lib/aws-lambda";

const backend = defineBackend({
  auth,
  data,
});

// @aws-amplify/backend hardcodes the branch-linker Lambda to nodejs22.x, which
// reaches end of support on 2027-05-30. Move it to nodejs24.x. Remove this
// override once the library ships a supported runtime.
// Only this function's CloudFormation runtime is changed; the handler bundle is unchanged.
for (const child of backend.stack.node.findAll()) {
  if (
    CfnFunction.isCfnFunction(child) &&
    child.node.path.includes("AmplifyBranchLinker/CustomResourceLambda")
  ) {
    child.runtime = "nodejs24.x";
  }
}

const bedrockDataSource = backend.data.addHttpDataSource(
  "bedrockDS",
  "https://bedrock-runtime.us-east-1.amazonaws.com",
  {
    authorizationConfig: {
      signingRegion: "us-east-1",
      signingServiceName: "bedrock",
    },
  }
);

bedrockDataSource.grantPrincipal.addToPrincipalPolicy(
  new PolicyStatement({
    resources: [
      "arn:aws:bedrock:us-east-1::foundation-model/amazon.nova-micro-v1:0",
    ],
    actions: ["bedrock:InvokeModel"],

  })
);